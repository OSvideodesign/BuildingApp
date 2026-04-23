import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
// שים לב: הסרנו את ה-storage לחלוטין
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function Expense() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [receiptImage, setReceiptImage] = useState(''); 
  const [base64Data, setBase64Data] = useState(''); 
  const [loading, setLoading] = useState(false);

  const handleImageUpload = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: Platform.OS !== 'web',
        quality: 0.05, // כיווץ אגרסיבי במיוחד (5% איכות) - נכנס בקלות למסד נתונים
        base64: true, // חילוץ התמונה כטקסט טהור
      });

      if (!result.canceled) {
        setReceiptImage(result.assets[0].uri); 
        if (result.assets[0].base64) {
          // שומרים את מחרוזת הטקסט עם הקידומת הנכונה להצגה בדפדפן
          setBase64Data(`data:image/jpeg;base64,${result.assets[0].base64}`); 
        }
      }
    } catch (error) {
      if (Platform.OS === 'web') window.alert("שגיאה בגישה לגלריה");
      else Alert.alert('שגיאה', 'לא ניתן לפתוח את הגלריה');
    }
  };

  const handleSaveExpense = async () => {
    if (!amount || !description) {
      const msg = 'נא להזין סכום ותיאור להוצאה.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('שגיאה', msg);
      return;
    }

    if (loading) return; 
    setLoading(true);

    try {
      // שומרים *הכל* למסד הנתונים הרגיל בשבריר שניה
      await addDoc(collection(db, "transactions"), {
        type: 'expense',
        amount: parseFloat(amount),
        description: description,
        receiptUrl: base64Data || null, // מחרוזת הטקסט הארוכה נשמרת כאן כ"תמונה"
        createdAt: new Date().toISOString(),
      });
      
      const successMsg = 'ההוצאה נרשמה בהצלחה!';
      if (Platform.OS === 'web') window.alert(successMsg);
      else Alert.alert('הצלחה', successMsg);
      
      setAmount('');
      setDescription('');
      setReceiptImage('');
      setBase64Data('');
      router.back();

    } catch (error) {
      console.error("Database Error: ", error);
      const errorMsg = `שגיאה בשמירה למסד: ${error.message}`;
      if (Platform.OS === 'web') window.alert(errorMsg);
      else Alert.alert('שגיאה', errorMsg);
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
        <Text style={styles.title}>רישום הוצאה חדשה</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.formContainer}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="cart-minus" size={60} color="#E53935" />
          </View>

          <Text style={styles.label}>סכום ההוצאה (₪)</Text>
          <TextInput 
            style={styles.inputAmount} 
            placeholder="0" 
            placeholderTextColor="#aaa" 
            keyboardType="numeric" 
            value={amount} 
            onChangeText={setAmount} 
            textAlign="center" 
          />

          <Text style={styles.label}>על מה יצא הכסף?</Text>
          <TextInput 
            style={styles.inputText} 
            placeholder="לדוגמה: חשבון חשמל לחודש מאי" 
            placeholderTextColor="#999" 
            value={description} 
            onChangeText={setDescription} 
            textAlign="right" 
          />

          <View style={styles.imageSection}>
            {receiptImage ? (
              <View style={styles.previewBox}>
                <Image source={{ uri: receiptImage }} style={styles.previewImage} />
                <TouchableOpacity style={styles.removeBtn} onPress={() => { setReceiptImage(''); setBase64Data(''); }}>
                  <Text style={styles.removeBtnText}>הסר חשבונית</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadButton} onPress={handleImageUpload}>
                <MaterialCommunityIcons name="camera-plus" size={24} color="#7289DA" />
                <Text style={styles.uploadButtonText}>צרף תצלום חשבונית (אופציונלי)</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity style={styles.submitButton} onPress={handleSaveExpense} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>רשום הוצאה</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40, position: 'relative' },
  backButton: { position: 'absolute', right: 20, top: 40, zIndex: 1 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  scrollContent: { paddingBottom: 30 },
  formContainer: { backgroundColor: '#fff', margin: 20, padding: 25, borderRadius: 15, elevation: 5 },
  iconContainer: { alignItems: 'center', marginBottom: 20 },
  label: { fontSize: 16, fontWeight: 'bold', color: '#555', textAlign: 'right', marginBottom: 10, marginTop: 15 },
  inputAmount: { backgroundColor: '#f9f9f9', fontSize: 32, fontWeight: 'bold', color: '#E53935', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0' },
  inputText: { backgroundColor: '#f9f9f9', fontSize: 16, padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0' },
  imageSection: { marginTop: 10 },
  uploadButton: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF2FF', padding: 15, borderRadius: 10, marginTop: 20, borderWidth: 1, borderColor: '#7289DA', borderStyle: 'dashed' },
  uploadButtonText: { color: '#7289DA', fontSize: 16, fontWeight: 'bold', marginRight: 10 },
  previewBox: { alignItems: 'center', marginTop: 20 },
  previewImage: { width: '100%', height: 150, borderRadius: 10, resizeMode: 'cover' },
  removeBtn: { marginTop: 10, padding: 8, backgroundColor: '#ffebee', borderRadius: 8 },
  removeBtnText: { color: '#E53935', fontWeight: 'bold' },
  submitButton: { backgroundColor: '#E53935', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 30 },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});