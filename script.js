const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const predictBtn = document.getElementById('predict-btn');
const previewContainer = document.getElementById('preview-container');
const imagePreview = document.getElementById('image-preview');
const removeBtn = document.getElementById('remove-btn');
const resultSection = document.getElementById('result-section');
const labelText = document.getElementById('label-text');
const confidencePercentage = document.getElementById('confidence-percentage');
const confidenceFill = document.getElementById('confidence-fill');
const loader = document.querySelector('.loader');
const btnText = document.querySelector('.btn-text');

let selectedFile = null;

// Handle click on drop zone to trigger file input
dropZone.onclick = () => fileInput.click();

// Handle file selection
fileInput.onchange = (e) => {
    handleFiles(e.target.files);
};

// Handle Drag and Drop
dropZone.ondragover = (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
};

dropZone.ondragleave = () => {
    dropZone.classList.remove('dragover');
};

dropZone.ondrop = (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
};

function handleFiles(files) {
    if (files.length > 0) {
        selectedFile = files[0];
        if (selectedFile.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.src = e.target.result;
                previewContainer.hidden = false;
                predictBtn.disabled = false;
                resultSection.hidden = true;
            };
            reader.readAsDataURL(selectedFile);
        } else {
            alert('Please select an image file.');
            selectedFile = null;
        }
    }
}

// Remove image
removeBtn.onclick = (e) => {
    e.stopPropagation();
    selectedFile = null;
    fileInput.value = '';
    previewContainer.hidden = true;
    predictBtn.disabled = true;
    resultSection.hidden = true;
};

// Predict
predictBtn.onclick = async () => {
    if (!selectedFile) return;

    try {
        setLoading(true);
        
        const formData = new FormData();
        formData.append('file', selectedFile);

        const response = await fetch('http://localhost:8000/predict', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) throw new Error('Prediction failed');

        const data = await response.json();
        displayResult(data);
    } catch (error) {
        console.error(error);
        alert('An error occurred while connecting to the server. Make sure the FastAPI backend is running at http://localhost:8000');
    } finally {
        setLoading(false);
    }
};

function setLoading(isLoading) {
    predictBtn.disabled = isLoading;
    loader.hidden = !isLoading;
    btnText.textContent = isLoading ? 'Processing...' : 'Classify Image';
}

function displayResult(data) {
    resultSection.hidden = false;
    labelText.textContent = data.label;
    
    // Animate color based on label
    if (data.label === 'cat') {
        labelText.style.color = '#10b981'; // Success Green
    } else {
        labelText.style.color = '#f43f5e'; // Accent Red
    }

    const conf = (data.confidence * 100).toFixed(1);
    confidencePercentage.textContent = `${conf}%`;
    
    // Small delay for animation trigger
    setTimeout(() => {
        confidenceFill.style.width = `${conf}%`;
    }, 100);

    resultSection.scrollIntoView({ behavior: 'smooth' });
}
