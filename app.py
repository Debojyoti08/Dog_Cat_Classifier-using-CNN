from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
import tensorflow as tf
import numpy as np
from PIL import Image
import io

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# load Keras model once on startup
model = tf.keras.models.load_model("model1.keras")

# determine expected input size from model
input_shape = model.input_shape
# handle case where model.input_shape is a list (multiple inputs)
if isinstance(input_shape, list):
    input_shape = input_shape[0]

# input_shape should be (None, height, width, channels)
_, IMG_HEIGHT, IMG_WIDTH, _ = input_shape

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    # basic validation
    if file.content_type.split("/")[0] != "image":
        raise HTTPException(status_code=400, detail="Uploaded file is not an image.")

    contents = await file.read()
    try:
        img = Image.open(io.BytesIO(contents))
    except Exception:
        raise HTTPException(status_code=400, detail="Cannot open image.")

    # preprocess image
    img = img.convert("RGB")
    img = img.resize((IMG_WIDTH, IMG_HEIGHT))
    x = np.array(img) / 255.0
    x = np.expand_dims(x, axis=0)

    preds = model.predict(x)

    # interpret prediction
    label = None
    confidence = None
    # binary models may produce shape (1,1) or (1,2)
    if preds.ndim == 2 and preds.shape[1] == 1:
        confidence = float(preds[0][0])
        label = "dog" if confidence > 0.5 else "cat"
    elif preds.ndim == 2 and preds.shape[1] == 2:
        # assume softmax over two classes [cat, dog]
        confidence = float(preds[0][1])
        label = "dog" if confidence > 0.5 else "cat"
    else:
        # fallback: take highest score
        idx = int(np.argmax(preds[0]))
        label = "dog" if idx == 1 else "cat"
        confidence = float(preds[0][idx])

    return {"label": label, "confidence": confidence}

@app.get("/")
def read_root():
    return {"message": "Cats vs Dogs classifier is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
