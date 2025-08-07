import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import HomeScreen from './screens/home';
import { Text } from 'react-native';
import authentication_screen from './screens/registration';
import { createStaticNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Liveobjection from './screens/liveobjection';
import TextExtraction from './screens/textextraction';
import AsyncStorage from '@react-native-async-storage/async-storage';

function App() {
  const [initialRoute, setInitialRoute] = useState<'Home' | 'Auth' | null>(null);

  useEffect(() => {
    const checkLoginStatus = async () => {
      const userId = await AsyncStorage.getItem('userId');
      setInitialRoute(userId ? 'Home' : 'Auth');
    };
    checkLoginStatus();
  }, []);

  if (!initialRoute) return null; // optional: show loading spinner here

  const RootStack = createNativeStackNavigator({
    screenOptions: {
      headerShown: false
    },
    initialRouteName: initialRoute,
    screens: {
      Auth: authentication_screen,
      Home: HomeScreen,
      LiveDetection: Liveobjection,
      TextExtraction: TextExtraction,
    },
  });

  const Navigation = createStaticNavigation(RootStack);
  return <Navigation />;
}

export default App;