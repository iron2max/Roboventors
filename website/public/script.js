/* =================================
   ROBO VENTORS — JAVASCRIPT
================================= */

// ================================
// FREE TOUR MODAL
// ================================

function openTour() {
    const modal = document.getElementById("tourModal");

    modal.classList.add("active");

    document.body.style.overflow = "hidden";
}


function closeTour() {
    const modal = document.getElementById("tourModal");

    modal.classList.remove("active");

    document.body.style.overflow = "";
}


// ================================
// CLOSE WHEN CLICKING OUTSIDE
// ================================

document.getElementById("tourModal").addEventListener("click", function (event) {

    if (event.target === this) {
        closeTour();
    }

});


// ================================
// ESC KEY CLOSES MODAL
// ================================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeTour();
    }

});


// ================================
// FREE TOUR FORM
// ================================

const tourForm = document.getElementById("tourForm");

tourForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const formMessage = document.getElementById("formMessage");
    const submitButton = tourForm.querySelector(".submit-button");

    // Change button while sending
    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    formMessage.textContent = "";

    // Collect form data
    const formData = new FormData(tourForm);

    const data = {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        date: formData.get("date"),
        students: formData.get("students"),
        message: formData.get("message")
    };


    try {

        const response = await fetch("/api/free-tour", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(data)

        });


        const result = await response.json();


        if (result.success) {

            formMessage.textContent =
                "✓ Tour request sent successfully!";

            tourForm.reset();

            submitButton.textContent = "Request Sent ✓";


            // Close popup after 2 seconds
            setTimeout(function () {

                closeTour();

                submitButton.disabled = false;
                submitButton.textContent =
                    "Submit Tour Request →";

                formMessage.textContent = "";

            }, 2000);

        } else {

            throw new Error(
                result.message ||
                "Something went wrong."
            );

        }

    } catch (error) {

        console.error("TOUR FORM ERROR:", error);

        formMessage.textContent =
            "✕ Unable to send request. Please try again.";

        submitButton.disabled = false;
        submitButton.textContent =
            "Submit Tour Request →";

    }

});