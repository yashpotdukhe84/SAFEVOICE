import React, {useEffect, useState} from 'react';
import {Alert, NativeModules, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {isValidPhone, normalizePhone, canArm} from '../safety/validation';

type Session = {active: boolean; message: string};
const safety = NativeModules.SafeVoiceSafety as {
  start(phone: string, live: boolean, manual: boolean): Promise<void>;
  stop(): Promise<void>;
  status(): Promise<Session>;
} | undefined;

async function permissions(live: boolean) {
  const requested: Parameters<typeof PermissionsAndroid.requestMultiple>[0] = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];
  if (live) requested.push(PermissionsAndroid.PERMISSIONS.SEND_SMS);
  if (Number(Platform.Version) >= 33) requested.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  const results = await PermissionsAndroid.requestMultiple(requested);
  return requested.every(p => p === PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION || results[p] === PermissionsAndroid.RESULTS.GRANTED);
}
export default function SafetyScreen({uid, onSignOut}: {uid: string; onSignOut?: () => void}) {
  const [phone, setPhone] = useState('');
  const [session, setSession] = useState<Session>({active: false, message: 'Disarmed'});
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const key = 'safevoice.contact.' + uid;
  useEffect(() => {
    let mounted = true;
    setReady(false);
    AsyncStorage.getItem(key).then(value => {if (mounted) {setPhone(value || ''); setReady(true);}}).catch(() => {if (mounted) setReady(true);});
    const timer = setInterval(() => {
      safety?.status().then(s => {if (mounted) setSession(s);}).catch(() => {});
    }, 500);
    return () => {mounted = false; clearInterval(timer);};
  }, [key]);
  const arm = async (live: boolean, manual: boolean) => {
    if (busy || session.active) return;
    if (!safety || Platform.OS !== 'android') {Alert.alert('Android only', 'Automatic SMS and background monitoring require Android.'); return;}
    if (!isValidPhone(phone)) {Alert.alert('Trusted contact required', 'Enter an 8–15 digit phone number with country code.'); return;}
    setBusy(true);
    try {
      if (!canArm(phone, session.active, await permissions(live))) {Alert.alert('Permission needed', 'Grant microphone, precise location and notification permissions; live alerts also require SMS.'); return;}
      const number = normalizePhone(phone);
      await AsyncStorage.setItem(key, number);
      await safety.start(number, live, manual);
      setSession(await safety.status());
    } catch (e) {Alert.alert('Unable to start', String(e));}
    finally {setBusy(false);}
  };
  const confirm = (manual: boolean) => Alert.alert('Enable real SMS?', 'The chosen trusted contact can receive your location and an emergency text. Only proceed with their knowledge. An 8-second cancel window is provided.', [
    {text: 'Cancel', style: 'cancel'},
    {text: manual ? 'Start SOS' : 'Arm live mode', style: 'destructive', onPress: () => {void arm(true, manual);}},
  ]);
  const stop = async () => {try {await safety?.stop();} catch (e) {Alert.alert('Unable to stop', String(e));}};
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.brand}>SAFEVOICE</Text>
      <Text style={styles.title}>Your safety session</Text>
      {uid === "local" && <Text style={styles.note}>Local mode: Firebase is not configured.</Text>}
      <View style={styles.card}>
        <Text style={styles.label}>{session.active ? 'SESSION ACTIVE' : 'DISARMED'}</Text>
        <Text style={styles.status}>{session.message}</Text>
        {session.active && <Pressable style={styles.danger} onPress={stop}><Text style={styles.buttonText}>Disarm / cancel</Text></Pressable>}
      </View>
      <Text style={styles.label}>TRUSTED CONTACT</Text>
      <TextInput style={styles.input} placeholder="+91 98765 43210" placeholderTextColor="#8ba0aa" keyboardType="phone-pad" value={phone} onChangeText={setPhone} editable={!session.active && !busy && ready} maxLength={24}/>
      <Text style={styles.note}>Saved on this device for your profile. Use a consenting contact, never an emergency service number for tests.</Text>
      <Pressable disabled={busy || session.active || !ready} style={[styles.button, (busy || session.active || !ready) && styles.disabled]} onPress={() => {void arm(false, false);}}><Text style={styles.buttonText}>Start voice test (no SMS)</Text></Pressable>
      <Pressable disabled={busy || session.active || !ready} style={[styles.button, (busy || session.active || !ready) && styles.disabled]} onPress={() => {void arm(false, true);}}><Text style={styles.buttonText}>Test manual SOS</Text></Pressable>
      <Text style={styles.note}>Say “SafeVoice emergency” after arming. Monitoring lasts up to 15 minutes and ends after one alert. Recognition may stop on some devices.</Text>
      <Pressable disabled={busy || session.active || !ready} style={[styles.danger, (busy || session.active || !ready) && styles.disabled]} onPress={() => confirm(false)}><Text style={styles.buttonText}>Arm live voice alerts</Text></Pressable>
      <Pressable disabled={busy || session.active || !ready} style={[styles.danger, (busy || session.active || !ready) && styles.disabled]} onPress={() => confirm(true)}><Text style={styles.buttonText}>Manual SOS (real SMS)</Text></Pressable>
      <Text style={styles.note}>Prototype. SMS delivery, speech recognition and location are not guaranteed. Do not rely on this app as your only emergency response.</Text>
      {onSignOut && <Pressable disabled={session.active || busy} onPress={onSignOut}><Text style={styles.link}>Sign out</Text></Pressable>}
    </ScrollView>
  );
}
export const styles = StyleSheet.create({
  content: {padding: 24, paddingBottom: 48, gap: 14},
  brand: {color: '#72e3c8', fontSize: 14, fontWeight: '800', letterSpacing: 3},
  title: {color: '#f4fbff', fontSize: 29, fontWeight: '700'},
  card: {backgroundColor: '#152a36', borderRadius: 18, padding: 18, gap: 12},
  label: {color: '#93cbbf', fontSize: 12, fontWeight: '700', letterSpacing: 1},
  status: {color: '#f4fbff', fontSize: 20, fontWeight: '600'},
  input: {borderWidth: 1, borderColor: '#34505f', backgroundColor: '#112330', borderRadius: 12, padding: 14, color: '#f4fbff', fontSize: 16},
  note: {color: '#a5b9c3', fontSize: 14, lineHeight: 20},
  button: {backgroundColor: '#176c64', borderRadius: 12, padding: 15, alignItems: 'center'},
  danger: {backgroundColor: '#a63a4d', borderRadius: 12, padding: 15, alignItems: 'center'},
  buttonText: {color: '#fff', fontWeight: '700', fontSize: 16},
  disabled: {opacity: 0.45},
  link: {color: '#72e3c8', textAlign: 'center', padding: 10},
});
