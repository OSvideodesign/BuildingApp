import React, { useState } from 'react';
import { StyleSheet, View, Text, SafeAreaView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function Income() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveIncome = async () => {
    if (!amount || !description) {
      const msg = 'נא להזין סכום ותיאור להכנסה.';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('שגיאה', msg);
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "transactions"), {
        type: 'income',
        amount: parseFloat(amount),
        description: description,
        createdAt: new Date().toISOString(),
      });
      
      const successMsg = 'ההכנסה נרשמה בהצלחה בקופה!';
      Platform.OS === 'web' ? window.alert(successMsg) : Alert.alert('הצלחה', successMsg);
      
      // איפוס השדות כדי שלא יזכרו את הנתונים לפעם הבאה
      setAmount('');
      setDescription('');
      
      router.back();
    } catch (error) {
      const errorMsg = 'לא הצלחנו לשמור את ההכנסה. נסה שוב.';
      Platform.OS === 'web' ? window.alert(errorMsg) : Alert.alert('שגיאה', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>הוספת הכנסה לקופה</Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons name="plus-circle" size={60} color="#4CAF50" />
        </View>

        <Text style={styles.label}>סכום ההכנסה (₪)</Text>
        <TextInput 
          style={styles.inputAmount} 
          placeholder="0" 
          placeholderTextColor="#aaa" 
          keyboardType="numeric" 
          value={amount} 
          onChangeText={setAmount} 
          textAlign="center" 
        />

        <Text style={styles.label}>מקור / תיאור ההכנסה</Text>
        <TextInput 
          style={styles.inputText} 
          placeholder="לדוגמה: יתרה מחברת ניהול קודמת" 
          placeholderTextColor="#999" 
          value={description} 
          onChangeText={setDescription} 
          textAlign="right" 
        />

        <TouchableOpacity style={styles.submitButton} onPress={handleSaveIncome} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>הוסף לקופה</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40, position: 'relative', marginBottom: 20 },
  backButton: { position: 'absolute', right: 20, top: 40, zIndex: 1 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  formContainer: { backgroundColor: '#fff', margin: 20, padding: 25, borderRadius: 15, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  iconContainer: { alignItems: 'center', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: 'bold', color: '#555', textAlign: 'right', marginBottom: 10, marginTop: 15 },
  inputAmount: { backgroundColor: '#f9f9f9', fontSize: 32, fontWeight: 'bold', color: '#4CAF50', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0' },
  inputText: { backgroundColor: '#f9f9f9', fontSize: 16, padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0' },
  submitButton: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 30 },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});