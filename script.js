// Set your program date and time here (format: 'YYYY-MM-DD HH:MM:SS')
const programDate = new Date('2025-12-31 10:00:00').getTime();

// Countdown Timer
function updateCountdown() {
    const now = new Date().getTime();
    const distance = programDate - now;

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    document.getElementById('days').textContent = String(days).padStart(2, '0');
    document.getElementById('hours').textContent = String(hours).padStart(2, '0');
    document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
    document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');

    if (distance < 0) {
        document.getElementById('countdown').innerHTML = '<p style="font-size: 1.5em; color: #2e7d32;">Program has started!</p>';
    }
}

// Update countdown every second
setInterval(updateCountdown, 1000);
updateCountdown();

// Form elements
const form = document.getElementById('registrationForm');
const classSelect = document.getElementById('class');
const streamGroup = document.getElementById('streamGroup');
const courseGroup = document.getElementById('courseGroup');
const yearGroup = document.getElementById('yearGroup');
const streamInput = document.getElementById('stream');
const courseInput = document.getElementById('courseName');
const phoneInput = document.getElementById('phone');
const submitBtn = document.getElementById('submitBtn');
const yearInputs = document.querySelectorAll('input[name="year"]');

// Show/hide conditional fields based on class selection
classSelect.addEventListener('change', function() {
    const selectedClass = this.value;
    
    // Reset conditional fields
    streamGroup.style.display = 'none';
    courseGroup.style.display = 'none';
    yearGroup.style.display = 'none';
    streamInput.removeAttribute('required');
    courseInput.removeAttribute('required');
    streamInput.value = '';
    courseInput.value = '';
    
    // Clear year selection
    yearInputs.forEach(input => {
        input.checked = false;
        input.removeAttribute('required');
    });

    if (selectedClass === '+1' || selectedClass === '+2') {
        streamGroup.style.display = 'block';
        streamInput.setAttribute('required', 'required');
    } else if (selectedClass === 'Other') {
        courseGroup.style.display = 'block';
        yearGroup.style.display = 'block';
        courseInput.setAttribute('required', 'required');
        yearInputs.forEach(input => input.setAttribute('required', 'required'));
    }

    validateForm();
});

// Validate phone number (only digits)
phoneInput.addEventListener('input', function() {
    this.value = this.value.replace(/[^0-9]/g, '');
    validateForm();
});

// Form validation to show/hide submit button
function validateForm() {
    const name = document.getElementById('name').value.trim();
    const phone = phoneInput.value;
    const gender = document.querySelector('input[name="gender"]:checked');
    const classValue = classSelect.value;
    const institution = document.getElementById('institution').value.trim();
    const nativePlace = document.getElementById('nativePlace').value.trim();

    let isValid = name && phone.length === 10 && gender && classValue && institution && nativePlace;

    // Check conditional fields
    if (classValue === '+1' || classValue === '+2') {
        isValid = isValid && streamInput.value.trim();
    } else if (classValue === 'Other') {
        const year = document.querySelector('input[name="year"]:checked');
        isValid = isValid && courseInput.value.trim() && year;
    }

    submitBtn.style.display = isValid ? 'block' : 'none';
}

// Add validation listeners to all form inputs
const formInputs = form.querySelectorAll('input, select');
formInputs.forEach(input => {
    input.addEventListener('input', validateForm);
    input.addEventListener('change', validateForm);
});

// Form submission
form.addEventListener('submit', async function(e) {
    e.preventDefault();

    const yearInput = document.querySelector('input[name="year"]:checked');
    
    const formData = {
        name: document.getElementById('name').value.trim(),
        phone: phoneInput.value,
        gender: document.querySelector('input[name="gender"]:checked').value,
        class: classSelect.value,
        stream: streamInput.value.trim() || null,
        courseName: courseInput.value.trim() || null,
        year: yearInput ? yearInput.value : null,
        institution: document.getElementById('institution').value.trim(),
        nativePlace: document.getElementById('nativePlace').value.trim(),
        registrationDate: new Date().toISOString()
    };

    try {
        const response = await fetch('http://localhost:3000/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (response.ok || result.success) {
            // Hide form and show success message
            form.style.display = 'none';
            document.querySelector('.form-container h2').style.display = 'none';
            document.getElementById('successMessage').style.display = 'block';
            
            // Reset form after 5 seconds
            setTimeout(() => {
                form.reset();
                form.style.display = 'block';
                document.querySelector('.form-container h2').style.display = 'block';
                document.getElementById('successMessage').style.display = 'none';
                submitBtn.style.display = 'none';
                streamGroup.style.display = 'none';
                courseGroup.style.display = 'none';
                yearGroup.style.display = 'none';
            }, 5000);
        } else {
            alert('Registration failed: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to submit registration. Please make sure the server is running.');
    }
});
