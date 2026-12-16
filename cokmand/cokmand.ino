#include <WiFi.h>
#include "driver/i2s.h"

// =====================================================
// WIFI
// =====================================================

const char* WIFI_SSID = "Mohit";
const char* WIFI_PASSWORD = "mohit123";

const char* SERVER_HOST = "172.20.10.11";
const uint16_t SERVER_PORT = 5000;
const char* SERVER_PATH = "/transcribe";

// =====================================================
// INMP441
// =====================================================

#define I2S_PORT I2S_NUM_0

#define I2S_BCLK 16
#define I2S_LRCL 17
#define I2S_DIN  34

#define SAMPLE_RATE 16000
#define BLOCK_SIZE 256

// =====================================================
// VOICE DETECTION
// =====================================================

#define VOICE_THRESHOLD 2000

// Wait after a valid command before listening again
#define COOLDOWN_TIME_MS 1000

// Stop recording after this much silence
#define SILENCE_TIME_MS 1000

// Minimum recording time
#define MIN_RECORD_TIME_MS 350

// Minimum number of detected voice blocks
#define MIN_VOICE_BLOCKS 3

// =====================================================
// RECORDING / MEMORY
// =====================================================

// Maximum recording buffer = 2 seconds
#define RECORD_BUFFER_SECONDS 2
#define RECORD_SAMPLES (SAMPLE_RATE * RECORD_BUFFER_SECONDS)

// 200 ms pre-roll
#define PRE_ROLL_MS 200
#define PRE_ROLL_SAMPLES ((SAMPLE_RATE * PRE_ROLL_MS) / 1000)

// =====================================================
// MEMORY
// =====================================================

int16_t* audioBuffer = nullptr;

// 200 ms = 3200 samples = 6.4 KB
int16_t preRoll[PRE_ROLL_SAMPLES];

// Temporary I2S buffer
int32_t i2sBuffer[BLOCK_SIZE];

// =====================================================
// I2S SETUP
// =====================================================

void setupI2S()
{
  i2s_config_t i2s_config = {};

  i2s_config.mode =
      (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_RX);

  i2s_config.sample_rate = SAMPLE_RATE;

  i2s_config.bits_per_sample =
      I2S_BITS_PER_SAMPLE_32BIT;

  i2s_config.channel_format =
      I2S_CHANNEL_FMT_ONLY_LEFT;

  i2s_config.communication_format =
      I2S_COMM_FORMAT_I2S;

  i2s_config.intr_alloc_flags =
      ESP_INTR_FLAG_LEVEL1;

  i2s_config.dma_buf_count = 4;
  i2s_config.dma_buf_len = BLOCK_SIZE;

  i2s_config.use_apll = false;

  i2s_config.tx_desc_auto_clear = false;

  i2s_config.fixed_mclk = 0;

  esp_err_t result =
      i2s_driver_install(
          I2S_PORT,
          &i2s_config,
          0,
          NULL
      );

  if (result != ESP_OK)
  {
    Serial.print("I2S driver install failed: ");
    Serial.println(result);
    return;
  }

  // INMP441 does not require MCLK
  i2s_pin_config_t pin_config = {
    .bck_io_num = I2S_BCLK,
    .ws_io_num = I2S_LRCL,
    .data_out_num = I2S_PIN_NO_CHANGE,
    .data_in_num = I2S_DIN
  };

  result =
      i2s_set_pin(
          I2S_PORT,
          &pin_config
      );

  if (result != ESP_OK)
  {
    Serial.print("I2S pin setup failed: ");
    Serial.println(result);
    return;
  }

  i2s_zero_dma_buffer(I2S_PORT);

  Serial.println("INMP441 initialized.");
}


// =====================================================
// READ AUDIO BLOCK
// =====================================================

float readAudioBlock(
    int16_t* output,
    int samples
)
{
  size_t bytesRead = 0;

  esp_err_t result =
      i2s_read(
          I2S_PORT,
          (void*)i2sBuffer,
          samples * sizeof(int32_t),
          &bytesRead,
          1000 / portTICK_PERIOD_MS
      );

  if (result != ESP_OK)
  {
    Serial.print("I2S read error: ");
    Serial.println(result);
    return 0;
  }

  int count =
      bytesRead / sizeof(int32_t);

  if (count == 0)
    return 0;

  long sum = 0;

  for (int i = 0; i < count; i++)
  {
    // Correct scaling established during Stage 2 test
    int32_t sample =
        i2sBuffer[i] >> 16;

    if (sample > 32767)
      sample = 32767;

    if (sample < -32768)
      sample = -32768;

    output[i] =
        (int16_t)sample;

    sum += abs(output[i]);
  }

  return (float)sum / count;
}


// =====================================================
// CREATE WAV HEADER
// =====================================================

void createWavHeader(
    uint8_t* header,
    uint32_t audioDataLength
)
{
  uint32_t fileSize =
      audioDataLength + 36;

  uint16_t audioFormat = 1;
  uint16_t channels = 1;
  uint32_t sampleRate = SAMPLE_RATE;
  uint16_t bitsPerSample = 16;

  uint32_t byteRate =
      sampleRate *
      channels *
      bitsPerSample / 8;

  uint16_t blockAlign =
      channels *
      bitsPerSample / 8;

  // RIFF
  header[0] = 'R';
  header[1] = 'I';
  header[2] = 'F';
  header[3] = 'F';

  header[4] = fileSize & 0xFF;
  header[5] = (fileSize >> 8) & 0xFF;
  header[6] = (fileSize >> 16) & 0xFF;
  header[7] = (fileSize >> 24) & 0xFF;

  header[8] = 'W';
  header[9] = 'A';
  header[10] = 'V';
  header[11] = 'E';

  // fmt
  header[12] = 'f';
  header[13] = 'm';
  header[14] = 't';
  header[15] = ' ';

  header[16] = 16;
  header[17] = 0;
  header[18] = 0;
  header[19] = 0;

  header[20] = audioFormat;
  header[21] = 0;

  header[22] = channels;
  header[23] = 0;

  header[24] = sampleRate & 0xFF;
  header[25] = (sampleRate >> 8) & 0xFF;
  header[26] = (sampleRate >> 16) & 0xFF;
  header[27] = (sampleRate >> 24) & 0xFF;

  header[28] = byteRate & 0xFF;
  header[29] = (byteRate >> 8) & 0xFF;
  header[30] = (byteRate >> 16) & 0xFF;
  header[31] = (byteRate >> 24) & 0xFF;

  header[32] = blockAlign;
  header[33] = 0;

  header[34] = bitsPerSample;
  header[35] = 0;

  // data
  header[36] = 'd';
  header[37] = 'a';
  header[38] = 't';
  header[39] = 'a';

  header[40] = audioDataLength & 0xFF;
  header[41] = (audioDataLength >> 8) & 0xFF;
  header[42] = (audioDataLength >> 16) & 0xFF;
  header[43] = (audioDataLength >> 24) & 0xFF;
}


// =====================================================
// WRITE ALL DATA
// =====================================================

bool writeAll(
    WiFiClient& client,
    const uint8_t* data,
    size_t length
)
{
  size_t sent = 0;

  while (sent < length)
  {
    size_t n =
        client.write(
            data + sent,
            length - sent
        );

    if (n == 0)
      return false;

    sent += n;
  }

  return true;
}


// =====================================================
// SEND AUDIO TO PC / GOOGLE STT SERVER
// =====================================================

void sendAudioToServer(
    int sampleCount
)
{
  uint32_t audioDataLength =
      sampleCount * sizeof(int16_t);

  uint32_t wavLength =
      44 + audioDataLength;

  Serial.println();
  Serial.println("==============================");
  Serial.println("SENDING AUDIO TO SERVER");
  Serial.println("==============================");

  Serial.print("Samples: ");
  Serial.println(sampleCount);

  Serial.print("Duration: ");
  Serial.print(
      (float)sampleCount / SAMPLE_RATE
  );
  Serial.println(" sec");

  Serial.print("WAV size: ");
  Serial.println(wavLength);

  WiFiClient client;

  Serial.println("Connecting to PC...");

  if (!client.connect(
          SERVER_HOST,
          SERVER_PORT))
  {
    Serial.println(
        "ERROR: Cannot connect to server."
    );
    return;
  }

  Serial.println("Connected.");

  // HTTP request
  client.print("POST ");
  client.print(SERVER_PATH);
  client.println(" HTTP/1.1");

  client.print("Host: ");
  client.print(SERVER_HOST);
  client.print(":");
  client.println(SERVER_PORT);

  client.println(
      "Content-Type: audio/wav"
  );

  client.print("Content-Length: ");
  client.println(wavLength);

  client.println(
      "Connection: close"
  );

  client.println();

  // WAV header
  uint8_t wavHeader[44];

  createWavHeader(
      wavHeader,
      audioDataLength
  );

  if (!writeAll(
          client,
          wavHeader,
          44))
  {
    Serial.println(
        "ERROR sending WAV header."
    );

    client.stop();
    return;
  }

  // Audio data
  uint8_t* audioBytes =
      (uint8_t*)audioBuffer;

  size_t totalSent = 0;

  const size_t CHUNK_SIZE = 1024;

  while (totalSent < audioDataLength)
  {
    size_t remaining =
        audioDataLength - totalSent;

    size_t chunk =
        remaining > CHUNK_SIZE
        ? CHUNK_SIZE
        : remaining;

    if (!writeAll(
            client,
            audioBytes + totalSent,
            chunk))
    {
      Serial.println(
          "ERROR sending audio."
      );

      client.stop();
      return;
    }

    totalSent += chunk;
  }

  Serial.println("Audio uploaded.");
  Serial.println(
      "Waiting for Google STT..."
  );

  // Wait for server response
  unsigned long start =
      millis();

  while (!client.available())
  {
    if (!client.connected())
      break;

    if (millis() - start > 15000)
    {
      Serial.println(
          "Server response timeout."
      );

      client.stop();
      return;
    }

    delay(10);
  }

  // Read response
  String response = "";

  while (
      client.connected() ||
      client.available())
  {
    if (client.available())
    {
      response +=
          client.readString();
    }
    else
    {
      delay(10);
    }
  }

  client.stop();

  Serial.println();
  Serial.println("==============================");
  Serial.println("SERVER RESPONSE");
  Serial.println("==============================");

  Serial.println(response);

  // -------------------------------------------------
  // Extract recognized text
  // -------------------------------------------------

  int textStart =
      response.indexOf(
          "\"text\":\""
      );

  if (textStart >= 0)
  {
    textStart += 8;

    int textEnd =
        response.indexOf(
            "\"",
            textStart
        );

    if (textEnd > textStart)
    {
      String text =
          response.substring(
              textStart,
              textEnd
          );

      Serial.print(
          "Recognized text: "
      );

      Serial.println(text);
    }
  }

  // -------------------------------------------------
  // Extract command
  // -------------------------------------------------

  int cmdStart =
      response.indexOf(
          "\"command\":\""
      );

  if (cmdStart >= 0)
  {
    cmdStart += 11;

    int cmdEnd =
        response.indexOf(
            "\"",
            cmdStart
        );

    if (cmdEnd > cmdStart)
    {
      String command =
          response.substring(
              cmdStart,
              cmdEnd
          );

      Serial.print(
          "ROBOT COMMAND: "
      );

      Serial.println(command);
    }
  }

  Serial.println("==============================");
}


// =====================================================
// MICROPHONE COOLDOWN
// =====================================================

void waitForMicrophoneToSettle()
{
  Serial.println(
      "Cooling down microphone..."
  );

  unsigned long start =
      millis();

  int16_t block[BLOCK_SIZE];

  // Discard audio for 1 second
  while (
      millis() - start <
      COOLDOWN_TIME_MS)
  {
    readAudioBlock(
        block,
        BLOCK_SIZE
    );
  }

  // Clear remaining I2S data
  i2s_zero_dma_buffer(
      I2S_PORT
  );

  Serial.println(
      "Microphone ready."
  );
}


// =====================================================
// RECORD VOICE
// =====================================================

void recordVoice()
{
  Serial.println();
  Serial.println(
      "Waiting for voice..."
  );

  Serial.println(
      "Speak a command..."
  );

  int16_t block[BLOCK_SIZE];

  int preRollIndex = 0;
  int preRollCount = 0;

  int voiceBlocks = 0;

  bool recording = false;

  int recordedSamples = 0;

  unsigned long voiceStartTime = 0;
  unsigned long lastVoiceTime = 0;

  while (true)
  {
    float level =
        readAudioBlock(
            block,
            BLOCK_SIZE
        );

    bool voiceDetected =
        level > VOICE_THRESHOLD;

    // ===============================================
    // WAITING FOR VOICE
    // ===============================================

    if (!recording)
    {
      // Continuously maintain pre-roll buffer
      for (
          int i = 0;
          i < BLOCK_SIZE;
          i++)
      {
        preRoll[preRollIndex] =
            block[i];

        preRollIndex++;

        if (
            preRollIndex >=
            PRE_ROLL_SAMPLES)
        {
          preRollIndex = 0;
        }

        if (
            preRollCount <
            PRE_ROLL_SAMPLES)
        {
          preRollCount++;
        }
      }

      // Voice detected
      if (voiceDetected)
      {
        Serial.println();
        Serial.println(
            "VOICE DETECTED!"
        );

        Serial.println(
            "RECORDING..."
        );

        recording = true;

        voiceStartTime =
            millis();

        lastVoiceTime =
            millis();

        voiceBlocks = 1;

        // -------------------------------------------
        // Copy pre-roll
        // -------------------------------------------

        int copyCount =
            preRollCount;

        if (
            copyCount >
            RECORD_SAMPLES)
        {
          copyCount =
              RECORD_SAMPLES;
        }

        int startIndex =
            preRollIndex -
            copyCount;

        if (startIndex < 0)
        {
          startIndex +=
              PRE_ROLL_SAMPLES;
        }

        for (
            int i = 0;
            i < copyCount;
            i++)
        {
          int index =
              (startIndex + i) %
              PRE_ROLL_SAMPLES;

          audioBuffer[
              recordedSamples++
          ] =
              preRoll[index];

          if (
              recordedSamples >=
              RECORD_SAMPLES)
          {
            break;
          }
        }
      }

      continue;
    }

    // ===============================================
    // RECORDING
    // ===============================================

    for (
        int i = 0;
        i < BLOCK_SIZE;
        i++)
    {
      if (
          recordedSamples <
          RECORD_SAMPLES)
      {
        audioBuffer[
            recordedSamples++
        ] =
            block[i];
      }
    }

    // Count voice blocks
    if (voiceDetected)
    {
      lastVoiceTime =
          millis();

      voiceBlocks++;
    }

    unsigned long now =
        millis();

    unsigned long recordingTime =
        now - voiceStartTime;

    unsigned long silenceTime =
        now - lastVoiceTime;

    bool minimumReached =
        recordingTime >=
        MIN_RECORD_TIME_MS;

    bool silenceReached =
        silenceTime >=
        SILENCE_TIME_MS;

    bool maximumReached =
        recordedSamples >=
        RECORD_SAMPLES;

    // ===============================================
    // STOP RECORDING
    // ===============================================

    if (
        minimumReached &&
        (
            silenceReached ||
            maximumReached
        )
       )
    {
      Serial.println();
      Serial.println(
          "RECORDING COMPLETE"
      );

      Serial.print(
          "Samples: "
      );

      Serial.println(
          recordedSamples
      );

      Serial.print(
          "Duration: "
      );

      Serial.print(
          (float)recordedSamples /
          SAMPLE_RATE
      );

      Serial.println(
          " sec"
      );

      Serial.print(
          "Voice blocks: "
      );

      Serial.println(
          voiceBlocks
      );

      break;
    }
  }

  // ===============================================
  // VALIDATE RECORDING
  // ===============================================

  if (
      voiceBlocks >=
      MIN_VOICE_BLOCKS)
  {
    sendAudioToServer(
        recordedSamples
    );

    // Only cool down after a valid
    // voice recording was submitted
    waitForMicrophoneToSettle();
  }
  else
  {
    Serial.println(
        "Recording rejected - not enough voice."
    );
  }
}


// =====================================================
// SETUP
// =====================================================

void setup()
{
  Serial.begin(115200);

  delay(1000);

  Serial.println();
  Serial.println("==============================");
  Serial.println(
      "RoboVentors Voice Robot"
  );
  Serial.println(
      "ESP32 + INMP441 + Google STT"
  );
  Serial.println("==============================");

  // ===============================================
  // Allocate 64 KB audio buffer
  // ===============================================

  Serial.println(
      "Allocating audio buffer..."
  );

  audioBuffer =
      (int16_t*)malloc(
          RECORD_SAMPLES *
          sizeof(int16_t)
      );

  if (audioBuffer == nullptr)
  {
    Serial.println(
        "ERROR: Audio buffer allocation failed!"
    );

    while (true)
    {
      delay(1000);
    }
  }

  Serial.print(
      "Audio buffer allocated: "
  );

  Serial.print(
      RECORD_SAMPLES *
      sizeof(int16_t)
  );

  Serial.println(
      " bytes"
  );

  // ===============================================
  // I2S
  // ===============================================

  setupI2S();

  // ===============================================
  // Wi-Fi
  // ===============================================

  Serial.println();
  Serial.println(
      "Connecting to Wi-Fi..."
  );

  WiFi.mode(WIFI_STA);

  WiFi.begin(
      WIFI_SSID,
      WIFI_PASSWORD
  );

  while (
      WiFi.status() !=
      WL_CONNECTED)
  {
    delay(500);
    Serial.print(".");
  }

  Serial.println();

  Serial.println(
      "Wi-Fi connected!"
  );

  Serial.print(
      "SSID: "
  );

  Serial.println(
      WiFi.SSID()
  );

  Serial.print(
      "ESP32 IP: "
  );

  Serial.println(
      WiFi.localIP()
  );

  Serial.print(
      "Gateway: "
  );

  Serial.println(
      WiFi.gatewayIP()
  );

  Serial.print(
      "Subnet: "
  );

  Serial.println(
      WiFi.subnetMask()
  );

  Serial.print(
      "RSSI: "
  );

  Serial.print(
      WiFi.RSSI()
  );

  Serial.println(
      " dBm"
  );

  Serial.print(
      "PC Server: http://"
  );

  Serial.print(
      SERVER_HOST
  );

  Serial.print(":");

  Serial.print(
      SERVER_PORT
  );

  Serial.println(
      SERVER_PATH
  );

  // ===============================================
  // Voice settings
  // ===============================================

  Serial.println();

  Serial.print(
      "Voice threshold: "
  );

  Serial.println(
      VOICE_THRESHOLD
  );

  Serial.print(
      "Silence timeout: "
  );

  Serial.print(
      SILENCE_TIME_MS
  );

  Serial.println(
      " ms"
  );

  Serial.print(
      "Minimum voice blocks: "
  );

  Serial.println(
      MIN_VOICE_BLOCKS
  );

  Serial.println();

  Serial.println(
      "System ready."
  );
}


// =====================================================
// LOOP
// =====================================================

void loop()
{
  // ===============================================
  // Check Wi-Fi
  // ===============================================

  if (
      WiFi.status() !=
      WL_CONNECTED)
  {
    Serial.println(
        "Wi-Fi disconnected."
    );

    WiFi.disconnect();

    WiFi.begin(
        WIFI_SSID,
        WIFI_PASSWORD
    );

    while (
        WiFi.status() !=
        WL_CONNECTED)
    {
      delay(500);
      Serial.print(".");
    }

    Serial.println();

    Serial.println(
        "Wi-Fi reconnected."
    );
  }

  // ===============================================
  // Listen for command
  // ===============================================

  recordVoice();

  delay(500);
}