from flask import Flask, request, jsonify
from ultralytics import YOLO
import cv2
import numpy as np
import base64
from flask_cors import CORS
from werkzeug.utils import secure_filename
import json
import os
import pytesseract
import io
from PIL import Image
app = Flask(__name__)
CORS(app)
model = YOLO("yolov8n.pt")  # use yolov8s.pt or larger if needed
UPLOAD_FOLDER = 'registered_faces'
DB_FILE = 'face_db.json'
PERSON_FILE = 'person.json'
import face_recognition
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Load face database
if os.path.exists(DB_FILE):
    with open(DB_FILE, 'r') as f:
        face_db = json.load(f)
else:
    face_db = {}

if os.path.exists(PERSON_FILE):
    with open(DB_FILE, 'r') as f:
        person_db = json.load(f)
else:
    person_db = {}

@app.route('/extract-text', methods=['POST'])
def extract_text():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400

    image_file = request.files['image']
    image = Image.open(image_file.stream)
    pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
    # Extract text using pytesseract
    text = pytesseract.image_to_string(image)

    return jsonify({'extracted_text': text.strip()}), 200
@app.route('/registerface', methods=['POST'])
def register_face():
    if 'image' not in request.files:
        return jsonify({"success": False, "message": "No image uploaded"}), 400

    file = request.files['image']
    user_id = request.form.get('user_id', 'default_user')  # You can pass user_id from app

    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    image = face_recognition.load_image_file(filepath)
    encodings = face_recognition.face_encodings(image)

    if not encodings:
        return jsonify({"success": False, "message": "No face found in the image"}), 400

    
    face_db[user_id] = encodings[0].tolist()
    with open(DB_FILE, 'w') as f:
        json.dump(face_db, f)

    return jsonify({"success": True, "message": "Face registered successfully"}), 200

@app.route('/addperson', methods=['POST'])
def addperson():
    if 'image' not in request.files:
        return jsonify({"success": False, "message": "No image uploaded"}), 400

    file = request.files['image']
    user_id = request.form.get('user_id', 'default_user')  # You can pass user_id from app

    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    image = face_recognition.load_image_file(filepath)
    encodings = face_recognition.face_encodings(image)

    if not encodings:
        return jsonify({"success": False, "message": "No face found in the image"}), 400

    
    person_db[user_id] = encodings[0].tolist()
    with open(PERSON_FILE, 'w') as f:
        json.dump(person_db, f)

    return jsonify({"success": True, "message": "Face registered successfully"}), 200

@app.route('/authenticateface', methods=['POST'])
def authenticate_face():
    if 'image' not in request.files:
        return jsonify({"success": False, "message": "No image uploaded"}), 400

    file = request.files['image']
    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    image = face_recognition.load_image_file(filepath)
    encodings = face_recognition.face_encodings(image)

    if not encodings:
        return jsonify({"success": False, "message": "No face found in image"}), 400

    input_encoding = encodings[0]

    for user_id, known_encoding in face_db.items():
        result = face_recognition.compare_faces([known_encoding], input_encoding, tolerance=0.5)
        if result[0]:
            return jsonify({"success": True, "user_id": user_id, "message": "Authenticated successfully"}), 200

    return jsonify({"success": False, "message": "Authentication failed"}), 401

@app.route('/detect', methods=['POST'])
def detect_objects():
    data = request.get_json()

    if not data or 'image' not in data:
        return jsonify({'error': 'Missing image data'}), 400

    try:
        # Decode base64 image
        image_data = base64.b64decode(data['image'])
        nparr = np.frombuffer(image_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        # Run detection
        results = model(img)
        detected_objects = set()

        for result in results:
            for box in result.boxes:
                cls_id = int(box.cls[0])
                label = model.names[cls_id]
                detected_objects.add(label)

                # Draw boxes
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf = float(box.conf[0])
                cv2.rectangle(img, (x1, y1), (x2, y2), (0, 255, 0), 2)
                cv2.putText(img, f"{label} {conf:.2f}", (x1, y1 - 10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

        # Encode output image back to base64
        _, buffer = cv2.imencode('.jpg', img)
        output_b64 = base64.b64encode(buffer).decode('utf-8')

        return jsonify({
            'detected_objects': list(detected_objects),
            'image': output_b64
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True,host="0.0.0.0")
