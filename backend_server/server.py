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
        # Decode base64 image with memory management
        image_data = base64.b64decode(data['image'])
        nparr = np.frombuffer(image_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        # Validate image
        if img is None:
            return jsonify({'error': 'Invalid image data'}), 400

        # Resize large images (maintain aspect ratio)
        height, width = img.shape[:2]
        MAX_DIMENSION = 1000
        if max(height, width) > MAX_DIMENSION:
            scale = MAX_DIMENSION / max(height, width)
            img = cv2.resize(img, None, fx=scale, fy=scale)

        # Convert to RGB for face recognition
        rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        # Run YOLO object detection first
        results = model(img)
        detected_objects = set()
        recognized_persons = []

        # Get all face encodings in the image once
        face_locations = face_recognition.face_locations(rgb_img)
        face_encodings = face_recognition.face_encodings(rgb_img, face_locations)

        # Create a list to track which faces have been matched
        matched_faces = [False] * len(face_encodings)

        for result in results:
            for box in result.boxes:
                cls_id = int(box.cls[0])
                label = model.names[cls_id]
                conf = float(box.conf[0])
                x1, y1, x2, y2 = map(int, box.xyxy[0])

                # Draw bounding box
                cv2.rectangle(img, (x1, y1), (x2, y2), (0, 255, 0), 2)
                cv2.putText(img, f"{label} {conf:.2f}", (x1, y1 - 10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

                # Only process person detections
                if label != 'person':
                    detected_objects.add(label)
                    continue

                # Find the best matching face within this person's bounding box
                best_match = None
                best_distance = 0.6  # Tolerance threshold

                for i, (face_encoding, face_location) in enumerate(zip(face_encodings, face_locations)):
                    if matched_faces[i]:
                        continue  # Skip already matched faces

                    # Check if this face is within the person's bounding box
                    (top, right, bottom, left) = face_location
                    if (left >= x1 and right <= x2 and top >= y1 and bottom <= y2):
                        # Compare with all known faces
                        for user_id, known_encoding in person_db.items():
                            distance = face_recognition.face_distance(
                                [np.array(known_encoding)],
                                face_encoding
                            )[0]
                            
                            if distance < best_distance:
                                best_distance = distance
                                best_match = (i, user_id)

                if best_match:
                    i, user_id = best_match
                    recognized_persons.append(user_id)
                    detected_objects.add(f"person:{user_id}")
                    cv2.putText(img, f"ID: {user_id}", (x1, y1 - 30),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)
                    matched_faces[i] = True  # Mark this face as matched
                else:
                    detected_objects.add('person')

        # Encode output image
        _, buffer = cv2.imencode('.jpg', img)
        output_b64 = base64.b64encode(buffer).decode('utf-8')
        print(f"Detected objects: {detected_objects}")
        return jsonify({
            'detected_objects': sorted(list(detected_objects)),
            'recognized_persons': recognized_persons,
            'image': output_b64
        })

    except Exception as e:
        print(f"Error in detection: {str(e)}")
        return jsonify({'error': str(e)}), 500
    
if __name__ == '__main__':
    app.run(debug=True,host="0.0.0.0")
