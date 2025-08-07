import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  TextInput,
  Alert,
  Platform,
  Modal,
  ActivityIndicator
} from 'react-native';
import FastImage from 'react-native-fast-image';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import axios from 'axios';

import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';

const { width, height } = Dimensions.get('window');

export default function LandingScreen() {
  type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;
  const navigation = useNavigation<NavigationProp>();

  const camera = useRef<Camera>(null);
  const device = useCameraDevice('front');
  const [hasPermission, setHasPermission] = useState(false);
  const [userId, setUserId] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  useEffect(() => {
    requestCameraPermission();
  }, []);

  const requestCameraPermission = async () => {
    const permission =
      Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;

    const result = await check(permission);
    if (result === RESULTS.GRANTED) {
      setHasPermission(true);
    } else {
      const requestResult = await request(permission);
      setHasPermission(requestResult === RESULTS.GRANTED);
    }
  };

  const handleRegisterPress = () => {
    setUserId('');
    setShowModal(true);
  };

  const confirmRegister = () => {
    if (!userId.trim()) {
      Alert.alert('Error', 'User ID is required');
      return;
    }

    setShowModal(false);
    setShowCamera(true);
  };

  const takePhotoAndRegister = async () => {
    setRegistering(true);
    try {
      if (!camera.current) return;

      const photo = await camera.current.takePhoto({ flash: 'off' });

      const formData = new FormData();
      formData.append('image', {
        uri: `file://${photo.path}`,
        name: 'photo.jpg',
        type: 'image/jpeg',
      });
      formData.append('user_id', userId);

      const url = 'http://192.168.10.10:5000/addperson';

      const response = await axios.post(url, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      Alert.alert('Success', response.data.message);
    } catch (error) {
      console.error('Person Add Error:', error);
      Alert.alert('Error', 'Something went wrong!');
    }
    setRegistering(false);
    setShowCamera(false);
  };

  return (
    <View style={styles.container}>
      <FastImage
        source={require('../assets/background.gif')}
        style={StyleSheet.absoluteFill}
        resizeMode={FastImage.resizeMode.cover}
      />

      <View style={styles.overlay}>
        <Text style={styles.title}>Welcome to the Detection App</Text>
        <Text style={styles.subtitle}>Please choose what you want to do</Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('LiveDetection')}
        >
          <Text style={styles.buttonText}>Live Detection</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('TextExtraction')}
        >
          <Text style={styles.buttonText}>Text Extraction</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: registering ? '#888' : '#1e90ff' }]}
          onPress={handleRegisterPress}
          disabled={registering}
        >
          {registering ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Add Person</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Show Camera for Registration */}
      {showCamera && device && hasPermission && (
        <Modal visible={showCamera} animationType="slide">
          <View style={styles.cameraScreen}>
            <Camera
              ref={camera}
              style={styles.cameraPreview}
              device={device}
              isActive={true}
              photo={true}
            />
            <TouchableOpacity style={styles.captureButton} onPress={takePhotoAndRegister}>
              <Text style={styles.buttonText}>Capture</Text>
            </TouchableOpacity>
          </View>
        </Modal>
      )}

      {/* User ID Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Enter User ID</Text>
            <TextInput
              placeholder="User ID"
              value={userId}
              onChangeText={setUserId}
              style={styles.modalInput}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setShowModal(false)} style={styles.modalButton}>
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmRegister} style={styles.modalButton}>
                <Text style={styles.buttonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 26,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#ccc',
    marginBottom: 40,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#1e90ff',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    marginBottom: 20,
    width: '80%',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
  },
  cameraScreen: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  cameraPreview: {
    flex: 1,
  },
  captureButton: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: '#1e90ff',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#aaa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    backgroundColor: '#fff',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    backgroundColor: '#1e90ff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
});