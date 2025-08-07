import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { Platform } from 'react-native';
import { PERMISSIONS, request, check, RESULTS } from 'react-native-permissions';

const TextExtraction = () => {
  const [hasPermission, setHasPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const cameraRef = useRef<Camera>(null);
  const device = useCameraDevice('back');
  // Ask permission on mount
  useEffect(() => {
    const requestPermission = async () => {
      const platformPermission = Platform.select({
  android: PERMISSIONS.ANDROID.CAMERA,
  ios: PERMISSIONS.IOS.CAMERA,
});

if (!platformPermission) {
  console.warn('Unsupported platform');
  return;
}

const result = await request(platformPermission);
setHasPermission(result === RESULTS.GRANTED);

    };

    requestPermission();
  }, []);

  const captureAndUpload = async () => {
    if (!cameraRef.current) return;

    try {
      setIsLoading(true);
      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
      });

      const photoUri = `file://${photo.path}`;

      const formData = new FormData();
      formData.append('image', {
        uri: photoUri,
        type: 'image/jpeg',
        name: 'photo.jpg',
      });

      const response = await fetch('http://192.168.10.5:5000/extract-text', {

        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();
      setExtractedText(data.extracted_text || 'No text found');
    } catch (err) {
  const error = err as Error;
  Alert.alert('Error', error.message);
}
 finally {
      setIsLoading(false);
    }
  };

  if (!device) return <ActivityIndicator style={{ flex: 1 }} />;

  return (
    <View style={styles.container}>
      {hasPermission ? (
        <>
          <Camera
            ref={cameraRef}
            style={styles.camera}
            device={device}
            isActive={true}
            photo={true}
          />
          <TouchableOpacity  style={styles.captureBtn} onPress={captureAndUpload}>
            <Text style={styles.btnText}>Capture & Upload</Text>
          </TouchableOpacity>
          {isLoading && <ActivityIndicator />}
          {extractedText ? (
            <Text style={styles.result}>Text: {extractedText}</Text>
          ) : null}
        </>
      ) : (
        <Text>No camera permission</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  captureBtn: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 10,
  },
  btnText: { color: '#fff', fontSize: 16 },
  result: {
    position: 'absolute',
    top: 40,
    color: '#fff',
    fontSize: 18,
    paddingHorizontal: 20,
  },
});

export default TextExtraction;
