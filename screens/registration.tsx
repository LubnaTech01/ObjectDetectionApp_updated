import React, { useEffect, useRef, useState } from 'react';
import { View, Button, StyleSheet, Text, Alert, Platform, TextInput } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useNavigation,
} from '@react-navigation/native';
export default function App() {
  const camera = useRef<Camera>(null);
  const device = useCameraDevice('front');
  const naivgation = useNavigation<any>();
  const [register_face,setregisterface]=useState(false)
  const [auth_face,setauthface]=useState(false)
  const [hasPermission, setHasPermission] = useState(false);
  const [userId, setUserId] = useState('');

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



 const authenticateFace = async () => {
  if (!camera.current) return;
  setauthface(true);

  try {
    const photo = await camera.current.takePhoto({ flash: 'off' });

    const formData = new FormData();
    formData.append('image', {
      uri: `file://${photo.path}`,
      name: 'photo.jpg',
      type: 'image/jpeg',
    });

    const url = 'http://192.168.10.10:5000//authenticateface';
    const response = await axios.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const data = response.data;

    if (data.success && data.user_id) {
      // ✅ Store user ID locally
      await AsyncStorage.setItem('userId', data.user_id);
      Alert.alert('Success', 'Authenticated successfully');
      naivgation.replace('Home');
    } else {
      Alert.alert('Failed', data.message || 'Authentication failed');
    }
  } catch (error) {
    console.error('Error:', error);
    Alert.alert('Error', 'Something went wrong!');
  }
  setauthface(false);
}

  const registerFace= async ()=>{
if (!camera.current) return;
    setregisterface(true)
    try {
      const photo = await camera.current.takePhoto({ flash: 'off' });

      const formData = new FormData();
      formData.append('image', {
        uri: `file://${photo.path}`,
        name: 'photo.jpg',
        type: 'image/jpeg',
      });

        if (!userId.trim()) {
          Alert.alert('Error', 'User ID is required to register face');
          setregisterface(false)
          return;
        }
        formData.append('user_id', userId);
      

      const url ='http://192.168.10.10:5000//registerface'


      const response = await axios.post(url, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
 
      Alert.alert('Response', response.data.message);
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Something went wrong!');
    }
    setregisterface(false)
  }
  if (!device || !hasPermission) {
    return <Text style={styles.text}>Waiting for camera permission...</Text>;
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={camera}
        style={styles.camera}
        device={device}
        isActive={true}
        photo={true}
      />

      <View style={styles.controls}>
        <TextInput
          placeholder="Enter User ID"
          value={userId}
          onChangeText={setUserId}
          style={styles.input}
        />
        <View style={styles.buttonGroup}>
          <Button title="Register Face" disabled={register_face} onPress={() =>registerFace()} />
          <Button title="Authenticate Face" disabled={auth_face} onPress={() => authenticateFace()} />
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 3 },
  controls: {
    flex: 2,
    padding: 10,
    backgroundColor: '#f5f5f5',
    justifyContent: 'space-evenly',
  },
  input: {
    borderWidth: 1,
    borderColor: '#aaa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  text: {
    flex: 1,
    textAlign: 'center',
    paddingTop: 50,
    fontSize: 18,
  },
});
