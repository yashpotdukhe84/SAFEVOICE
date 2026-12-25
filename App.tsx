import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, StatusBar, Text, TextInput} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {getApps} from '@react-native-firebase/app';
import {getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, FirebaseAuthTypes} from '@react-native-firebase/auth';
import SafetyScreen, {styles} from './src/screens/SafetyScreen';

function Root() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      if (!getApps().length) {setConfigured(false); return;}
      return onAuthStateChanged(getAuth(), account => {setUser(account); setConfigured(true);});
    } catch {setConfigured(false);}
  }, []);

  const submit = async (create: boolean) => {
    if (!email.trim() || password.length < 6) {Alert.alert('Check credentials', 'Enter an email and a password of at least six characters.'); return;}
    setBusy(true);
    try {
      if (create) await createUserWithEmailAndPassword(getAuth(), email.trim(), password);
      else await signInWithEmailAndPassword(getAuth(), email.trim(), password);
      setPassword('');
    } catch (e) {Alert.alert('Authentication failed', String(e));}
    finally {setBusy(false);}
  };
  if (configured === null) return <ActivityIndicator color="#72e3c8" style={{flex: 1}}/>;
  if (!configured) return <SafetyScreen uid="local" key="local"/>;
  if (user) return <SafetyScreen key={user.uid} uid={user.uid} onSignOut={() => {signOut(getAuth()).catch(e => Alert.alert('Sign out failed', String(e)));}}/>;
  return <SafeAreaView style={styles.content}>
    <Text style={styles.brand}>SAFEVOICE</Text>
    <Text style={styles.title}>Sign in</Text>
    <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#8ba0aa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"/>
    <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#8ba0aa" value={password} onChangeText={setPassword} secureTextEntry/>
    <Pressable disabled={busy} style={styles.button} onPress={() => {void submit(false);}}><Text style={styles.buttonText}>Sign in</Text></Pressable>
    <Pressable disabled={busy} onPress={() => {void submit(true);}}><Text style={styles.link}>Create account</Text></Pressable>
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><SafeAreaView style={{flex: 1, backgroundColor: '#0b1823'}}><StatusBar barStyle="light-content" backgroundColor="#0b1823"/><Root/></SafeAreaView></SafeAreaProvider>;
}
