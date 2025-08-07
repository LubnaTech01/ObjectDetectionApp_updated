import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Platform,
  Image,
  ScrollView,
  Button,
} from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import RNFS from 'react-native-fs';
import Tts from 'react-native-tts';

export default function Liveobjection() {
  const [hasPermission, setHasPermission] = useState(false);
  const [detectedObjects, setDetectedObjects] = useState<string[]>([]);
  const [recognizedPersons, setRecognizedPersons] = useState<string[]>([]);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);

  const device = useCameraDevice('back');
  const cameraRef = useRef<Camera>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Ask for camera permission
  useEffect(() => {
    (async () => {
      const cameraPermission = await request(
        Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA
      );
      if (cameraPermission === RESULTS.GRANTED) {
        setHasPermission(true);
      } else {
        Alert.alert('Camera permission denied');
      }
    })();
  }, []);

  // Start or stop detection loop
  useEffect(() => {
    if (isDetecting && hasPermission && device) {
      intervalRef.current = setInterval(captureAndSendImage, 3000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isDetecting, hasPermission, device]);

  // Capture image and send to server
  const captureAndSendImage = async () => {
    try {
      const photo = await cameraRef.current?.takePhoto({ flash: 'off' });
      if (photo?.path) {
        const base64 = await RNFS.readFile(photo.path, 'base64');

        const response = await fetch('http://192.168.10.10:5000/detect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64 }),
        });

        const result = await response.json();

        if (response.ok) {
          const objects = result.detected_objects || [];
          const persons = result.recognized_persons || [];

          let sentence = 'I see ';
          if (objects.length > 0) sentence += objects.join(', ');
          if (persons.length > 0) {
            if (objects.length > 0) sentence += ' and ';
            sentence += persons.join(', ');
          }

          Tts.speak(sentence);
          setDetectedObjects(objects);
          setRecognizedPersons(persons);
          setProcessedImage(`data:image/jpeg;base64,${result.image}`);
        } else {
          console.error('Detection error:', result.error);
        }
      }
    } catch (error) {
      console.error('Failed to capture or send image:', error);
    }
  };

  const toggleDetection = () => {
    setIsDetecting((prev) => !prev);
  };

  if (!device || !hasPermission) return <Text>Loading camera...</Text>;

  return (
   <View style={styles.container}>
  <Camera
    ref={cameraRef}
    style={styles.camera}
    device={device}
    isActive={true}
    photo={true}
  />

  <View style={styles.buttonContainer}>
    <Button
      title={isDetecting ? 'Stop Detection' : 'Start Detection'}
      onPress={toggleDetection}
      color={isDetecting ? '#d9534f' : '#5cb85c'}
    />
  </View>

  <ScrollView style={styles.results}>
    <Text style={styles.title}>Detected:</Text>

    {detectedObjects.length > 0 && (
      <React.Fragment>
        <Text style={styles.subtitle}>Objects:</Text>
        {detectedObjects.map((obj, idx) => (
          <Text key={idx} style={styles.item}>• {obj}</Text>
        ))}
      </React.Fragment>
    )}

    {recognizedPersons.length > 0 && (
      <React.Fragment>
        <Text style={styles.subtitle}>Recognized Persons:</Text>
        {recognizedPersons.map((name, idx) => (
          <Text key={idx} style={styles.item}>👤 {name}</Text>
        ))}
      </React.Fragment>
    )}

    {!detectedObjects.length && !recognizedPersons.length && (
      <Text style={styles.item}>Nothing detected yet.</Text>
    )}

    {processedImage && (
      <Image
        source={{ uri: processedImage }}
        style={styles.image}
        resizeMode="contain"
      />
    )}
  </ScrollView>
</View>

  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 2 },
  buttonContainer: {
    padding: 10,
    backgroundColor: '#f7f7f7',
    alignItems: 'center',
  },
  results: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 10,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 10,
    fontWeight: 'bold',
  },
  item: {
    fontSize: 14,
    marginBottom: 3,
  },
  image: {
    width: '100%',
    height: 200,
    marginTop: 10,
    borderRadius: 10,
  },
});
