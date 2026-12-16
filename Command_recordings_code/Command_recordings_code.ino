/*
  ROBOVENTORS VOICE - LITTLEFS WAV RECORDER
  -----------------------------------------

  ESP32-WROOM-32 + INMP441

  INMP441:
    VDD -> 3.3V
    GND -> GND
    SCK -> GPIO 33
    WS  -> GPIO 25
    SD  -> GPIO 32
    L/R -> GND

  Audio:
    16 kHz
    16-bit
    Mono

  Recording:
    10 seconds
    Saved directly to LittleFS

  IMPORTANT:
    LittleFS.begin(false) is used.
    The filesystem will NOT be formatted.
*/

#include <WiFi.h>
#include <WebServer.h>
#include <LittleFS.h>
#include "driver/i2s.h"


// ============================================================
// WIFI
// ============================================================

const char* WIFI_SSID = "J901";
const char* WIFI_PASSWORD = "Mohit123";


// ============================================================
// I2S
// ============================================================

#define I2S_PORT I2S_NUM_0

#define I2S_WS   17
#define I2S_SD   35
#define I2S_SCK  16


// ============================================================
// AUDIO
// ============================================================

#define SAMPLE_RATE      16000
#define RECORD_SECONDS   10


#define TOTAL_SAMPLES    (SAMPLE_RATE * RECORD_SECONDS)

#define WAV_FILE         "/recording.wav"


// ============================================================
// WEB SERVER
// ============================================================

WebServer server(80);


// ============================================================
// AUDIO BUFFER
// ============================================================

int32_t i2sBuffer[256];


// ============================================================
// WRITE LITTLE-ENDIAN 16 BIT
// ============================================================

void writeLE16(File &file, uint16_t value)
{
  uint8_t b[2];

  b[0] = value & 0xFF;
  b[1] = (value >> 8) & 0xFF;

  file.write(b, 2);
}


// ============================================================
// WRITE LITTLE-ENDIAN 32 BIT
// ============================================================

void writeLE32(File &file, uint32_t value)
{
  uint8_t b[4];

  b[0] = value & 0xFF;
  b[1] = (value >> 8) & 0xFF;
  b[2] = (value >> 16) & 0xFF;
  b[3] = (value >> 24) & 0xFF;

  file.write(b, 4);
}


// ============================================================
// WRITE COMPLETE WAV HEADER
// ============================================================

void writeWavHeader(File &file)
{
  uint32_t dataSize =
    TOTAL_SAMPLES * 2;

  uint32_t fileSize =
    dataSize + 36;

  uint32_t byteRate =
    SAMPLE_RATE * 2;

  uint16_t blockAlign =
    2;


  // RIFF

  file.write(
    (const uint8_t*)"RIFF",
    4
  );

  writeLE32(
    file,
    fileSize
  );


  // WAVE

  file.write(
    (const uint8_t*)"WAVE",
    4
  );


  // fmt

  file.write(
    (const uint8_t*)"fmt ",
    4
  );

  writeLE32(
    file,
    16
  );


  // PCM format

  writeLE16(
    file,
    1
  );


  // Mono

  writeLE16(
    file,
    1
  );


  // Sample rate

  writeLE32(
    file,
    SAMPLE_RATE
  );


  // Byte rate

  writeLE32(
    file,
    byteRate
  );


  // Block align

  writeLE16(
    file,
    blockAlign
  );


  // Bits per sample

  writeLE16(
    file,
    16
  );


  // Data

  file.write(
    (const uint8_t*)"data",
    4
  );

  writeLE32(
    file,
    dataSize
  );
}


// ============================================================
// I2S SETUP
// ============================================================

bool setupI2S()
{
  Serial.println(
    "[I2S] Starting..."
  );


  i2s_config_t config =
  {
    .mode =
      (i2s_mode_t)(
        I2S_MODE_MASTER |
        I2S_MODE_RX
      ),

    .sample_rate =
      SAMPLE_RATE,

    .bits_per_sample =
      I2S_BITS_PER_SAMPLE_32BIT,

    .channel_format =
      I2S_CHANNEL_FMT_ONLY_LEFT,

    .communication_format =
      I2S_COMM_FORMAT_I2S,

    .intr_alloc_flags =
      ESP_INTR_FLAG_LEVEL1,

    .dma_buf_count =
      8,

    .dma_buf_len =
      256,

    .use_apll =
      false,

    .tx_desc_auto_clear =
      false,

    .fixed_mclk =
      0
  };


  esp_err_t result;


  result =
    i2s_driver_install(
      I2S_PORT,
      &config,
      0,
      NULL
    );


  if (result != ESP_OK)
  {
    Serial.print(
      "[I2S] Driver error: "
    );

    Serial.println(result);

    return false;
  }


  i2s_pin_config_t pins =
  {
    .bck_io_num =
      I2S_SCK,

    .ws_io_num =
      I2S_WS,

    .data_out_num =
      I2S_PIN_NO_CHANGE,

    .data_in_num =
      I2S_SD
  };


  result =
    i2s_set_pin(
      I2S_PORT,
      &pins
    );


  if (result != ESP_OK)
  {
    Serial.print(
      "[I2S] Pin error: "
    );

    Serial.println(result);

    return false;
  }


  i2s_zero_dma_buffer(
    I2S_PORT
  );


  Serial.println(
    "[I2S] Ready"
  );

  return true;
}


// ============================================================
// RECORD TO LITTLEFS
// ============================================================

bool recordAudio()
{
  Serial.println();
  Serial.println(
    "========================================"
  );

  Serial.println(
    " RECORDING STARTS IN 2 SECONDS"
  );

  Serial.println(
    "========================================"
  );


  delay(2000);


  // ----------------------------------------------------------
  // Remove previous recording
  // ----------------------------------------------------------

  if (
    LittleFS.exists(
      WAV_FILE
    )
  )
  {
    LittleFS.remove(
      WAV_FILE
    );
  }


  // ----------------------------------------------------------
  // Open file
  // ----------------------------------------------------------

  File file =
    LittleFS.open(
      WAV_FILE,
      FILE_WRITE
    );


  if (!file)
  {
    Serial.println(
      "[LittleFS] ERROR: Cannot create file!"
    );

    return false;
  }


  // ----------------------------------------------------------
  // Write FINAL WAV header immediately
  // ----------------------------------------------------------

  writeWavHeader(file);


  Serial.println();
  Serial.println(
    ">>> SAY YOUR COMMAND NOW <<<"
  );

  Serial.println();


  // Clear old I2S data

  i2s_zero_dma_buffer(
    I2S_PORT
  );


  size_t samplesStored = 0;

  unsigned long startTime =
    millis();

  unsigned long lastStatus =
    millis();


  // ----------------------------------------------------------
  // RECORD
  // ----------------------------------------------------------

  while (
    samplesStored <
    TOTAL_SAMPLES
  )
  {
    size_t bytesRead = 0;


    esp_err_t result =
      i2s_read(
        I2S_PORT,
        i2sBuffer,
        sizeof(i2sBuffer),
        &bytesRead,
        pdMS_TO_TICKS(200)
      );


    if (result != ESP_OK)
    {
      Serial.print(
        "[I2S] Read error: "
      );

      Serial.println(result);

      continue;
    }


    if (bytesRead == 0)
    {
      continue;
    }


    int count =
      bytesRead /
      sizeof(int32_t);


    int samplesToWrite =
      count;


    if (
      samplesStored +
      samplesToWrite >
      TOTAL_SAMPLES
    )
    {
      samplesToWrite =
        TOTAL_SAMPLES -
        samplesStored;
    }


    // --------------------------------------------------------
    // Convert 32-bit I2S -> 16-bit PCM
    // --------------------------------------------------------

    for (
      int i = 0;
      i < samplesToWrite;
      i++
    )
    {
      int16_t sample =
        (int16_t)(
          i2sBuffer[i] >> 16
        );


      size_t written =
        file.write(
          (uint8_t*)&sample,
          sizeof(sample)
        );


      if (
        written != sizeof(sample)
      )
      {
        Serial.println(
          "[LittleFS] ERROR: Write failed!"
        );

        file.close();

        return false;
      }
    }


    samplesStored +=
      samplesToWrite;


    // --------------------------------------------------------
    // Status
    // --------------------------------------------------------

    if (
      millis() -
      lastStatus >= 500
    )
    {
      lastStatus =
        millis();


      Serial.print(
        "Recorded: "
      );

      Serial.print(
        (float)samplesStored /
        SAMPLE_RATE,
        2
      );

      Serial.print(
        " sec | "
      );

      Serial.print(
        samplesStored
      );

      Serial.println(
        " samples"
      );
    }
  }


  // ----------------------------------------------------------
  // Flush and close
  // ----------------------------------------------------------

  file.flush();

  file.close();


  // ----------------------------------------------------------
  // Verify file
  // ----------------------------------------------------------

  File check =
    LittleFS.open(
      WAV_FILE,
      "r"
    );


  if (!check)
  {
    Serial.println(
      "[LittleFS] ERROR: "
      "Cannot reopen recording!"
    );

    return false;
  }


  size_t fileSize =
    check.size();


  check.close();


  Serial.println();
  Serial.println(
    "========================================"
  );

  Serial.println(
    "       RECORDING FINISHED"
  );

  Serial.println(
    "========================================"
  );


  Serial.print(
    "Samples: "
  );

  Serial.println(
    samplesStored
  );


  Serial.print(
    "Duration: "
  );

  Serial.print(
    (float)samplesStored /
    SAMPLE_RATE,
    3
  );

  Serial.println(
    " seconds"
  );


  Serial.print(
    "File size: "
  );

  Serial.print(
    fileSize / 1024.0,
    1
  );

  Serial.println(
    " KB"
  );


  Serial.println();


  return true;
}


// ============================================================
// WEB PAGE
// ============================================================

void handleRoot()
{
  String page;


  page +=
    "<!DOCTYPE html>"
    "<html>"
    "<head>"
    "<meta name='viewport' "
    "content='width=device-width'>"
    "<title>Roboventors Voice Recorder</title>"
    "</head>"
    "<body>";


  page +=
    "<h2>Roboventors Voice Recorder</h2>";


  if (
    LittleFS.exists(
      WAV_FILE
    )
  )
  {
    File file =
      LittleFS.open(
        WAV_FILE,
        "r"
      );


    size_t fileSize =
      file.size();


    file.close();


    page +=
      "<h3>Recording available</h3>";


    page +=
      "<p>WAV size: ";


    page +=
      String(
        fileSize / 1024.0,
        1
      );


    page +=
      " KB</p>";


    page +=
      "<audio controls "
      "style='width:100%;'>";


    page +=
      "<source "
      "src='/recording.wav' "
      "type='audio/wav'>";


    page +=
      "Your browser does not support audio.";


    page +=
      "</audio>";


    page +=
      "<br><br>";


    page +=
      "<a href='/recording.wav' "
      "download='RoboventorsVoice.wav'>"
      "<button style='font-size:18px;"
      "padding:12px;'>"
      "Download WAV"
      "</button>"
      "</a>";


    page +=
      "<br><br>";


    page +=
      "<a href='/delete'>"
      "<button style='font-size:16px;"
      "padding:10px;'>"
      "Delete Recording"
      "</button>"
      "</a>";
  }
  else
  {
    page +=
      "<p>No recording available.</p>";
  }


  page +=
    "</body>"
    "</html>";


  server.send(
    200,
    "text/html",
    page
  );
}


// ============================================================
// WAV DOWNLOAD / PLAYBACK
// ============================================================

void handleWav()
{
  if (
    !LittleFS.exists(
      WAV_FILE
    )
  )
  {
    server.send(
      404,
      "text/plain",
      "No recording available."
    );

    return;
  }


  File file =
    LittleFS.open(
      WAV_FILE,
      "r"
    );


  if (!file)
  {
    server.send(
      500,
      "text/plain",
      "Cannot open WAV file."
    );

    return;
  }


  server.streamFile(
    file,
    "audio/wav"
  );


  file.close();
}


// ============================================================
// DELETE RECORDING
// ============================================================

void handleDelete()
{
  if (
    LittleFS.exists(
      WAV_FILE
    )
  )
  {
    LittleFS.remove(
      WAV_FILE
    );
  }


  server.send(
    200,
    "text/html",
    "<html>"
    "<body>"
    "<h3>Recording deleted.</h3>"
    "<a href='/'>Back</a>"
    "</body>"
    "</html>"
  );
}


// ============================================================
// WIFI
// ============================================================

void connectWiFi()
{
  Serial.println();

  Serial.print(
    "[WiFi] Connecting to "
  );

  Serial.println(
    WIFI_SSID
  );


  WiFi.mode(
    WIFI_STA
  );


  WiFi.begin(
    WIFI_SSID,
    WIFI_PASSWORD
  );


  int attempts = 0;


  while (
    WiFi.status() !=
    WL_CONNECTED &&
    attempts < 40
  )
  {
    delay(500);

    Serial.print(".");

    attempts++;
  }


  Serial.println();


  if (
    WiFi.status() ==
    WL_CONNECTED
  )
  {
    Serial.println(
      "[WiFi] Connected"
    );


    Serial.print(
      "[WiFi] IP address: "
    );

    Serial.println(
      WiFi.localIP()
    );
  }
  else
  {
    Serial.println(
      "[WiFi] ERROR: Connection failed."
    );
  }
}


// ============================================================
// SETUP
// ============================================================

void setup()
{
  Serial.begin(
    115200
  );


  delay(1000);


  Serial.println();
  Serial.println();

  Serial.println(
    "========================================"
  );

  Serial.println(
    " ROBOVENTORS LITTLEFS VOICE RECORDER"
  );

  Serial.println(
    "========================================"
  );


  // ----------------------------------------------------------
  // LittleFS
  // ----------------------------------------------------------

  Serial.println(
    "[LittleFS] Mounting..."
  );


  if (
    !LittleFS.begin(
      false
    )
  )
  {
    Serial.println(
      "[LittleFS] ERROR: Mount failed!"
    );

    Serial.println(
      "NO FORMAT WAS PERFORMED."
    );

    return;
  }


  Serial.println(
    "[LittleFS] Mounted."
  );


  Serial.print(
    "[LittleFS] Total: "
  );

  Serial.print(
    LittleFS.totalBytes() /
    1024
  );

  Serial.println(
    " KB"
  );


  Serial.print(
    "[LittleFS] Used: "
  );

  Serial.print(
    LittleFS.usedBytes() /
    1024
  );

  Serial.println(
    " KB"
  );


  // ----------------------------------------------------------
  // I2S
  // ----------------------------------------------------------

  if (!setupI2S())
  {
    return;
  }


  // ----------------------------------------------------------
  // WiFi
  // ----------------------------------------------------------

  connectWiFi();


  // ----------------------------------------------------------
  // Web server
  // ----------------------------------------------------------

  server.on(
    "/",
    HTTP_GET,
    handleRoot
  );


  server.on(
    "/recording.wav",
    HTTP_GET,
    handleWav
  );


  server.on(
    "/delete",
    HTTP_GET,
    handleDelete
  );


  server.begin();


  Serial.println(
    "[WEB] Server started."
  );


  Serial.print(
    "[WEB] Open: http://"
  );

  Serial.print(
    WiFi.localIP()
  );

  Serial.println(
    "/"
  );


  // ----------------------------------------------------------
  // Record
  // ----------------------------------------------------------

  recordAudio();


  // ----------------------------------------------------------
  // Final information
  // ----------------------------------------------------------

  Serial.println();

  Serial.println(
    "========================================"
  );

  Serial.println(
    " READY FOR PLAYBACK"
  );

  Serial.println(
    "========================================"
  );


  Serial.print(
    "Open: http://"
  );

  Serial.print(
    WiFi.localIP()
  );

  Serial.println(
    "/"
  );
}


// ============================================================
// LOOP
// ============================================================

void loop()
{
  server.handleClient();

  delay(2);
}