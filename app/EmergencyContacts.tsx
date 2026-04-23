import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, SafeAreaView, FlatList, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput, Linking } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, addDoc, getDocs, deleteDoc, doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';

export default function EmergencyContacts() {
  const router = useRouter();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchContacts = async () => {
    try {
      const user = auth.currentUser;
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          setIsAdmin(userDoc.data()?.role === 'admin');
        } else {
          setIsAdmin(true);
        }
      }

      const querySnapshot = await getDocs(collection(db, "emergencyContacts"));
      const list = [];
      querySnapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setContacts(list);
    } catch (error) {
      Alert.alert('שגיאה', 'לא הצלחנו למשוך את אנשי הקשר.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleAddContact = async () => {
    if (!name || !phone) {
      Alert.alert('שגיאה', 'נא להזין שם ומספר טלפון');
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "emergencyContacts"), {
        name,
        role: role || 'כללי',
        phone
      });
      
      setModalVisible(false);
      setName('');
      setRole('');
      setPhone('');
      fetchContacts(); 
    } catch (error) {
      Alert.alert('שגיאה', 'אירעה שגיאה בשמירת איש הקשר.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteContact = (id) => {
    Alert.alert('מחיקה', 'למחוק איש קשר זה?', [
      { text: 'ביטול', style: 'cancel' },
      { text: 'מחק', style: 'destructive', onPress: async () => {
          await deleteDoc(doc(db, "emergencyContacts", id));
          fetchContacts();
        }
      }
    ]);
  };

  const callNumber = (phoneNumber) => {
    Linking.openURL(`tel:${phoneNumber}`).catch(() => {
      Alert.alert('שגיאה', 'לא הצלחנו לבצע את החיוג.');
    });
  };

  const renderContactCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        <Text style={styles.contactRole}>{item.role}</Text>
        <Text style={styles.contactPhone}>{item.phone}</Text>
      </View>
      
      <View style={styles.actionsBox}>
        <TouchableOpacity style={styles.callButton} onPress={() => callNumber(item.phone)}>
          <MaterialCommunityIcons name="phone" size={28} color="#fff" />
        </TouchableOpacity>
        
        {isAdmin && (
          <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteContact(item.id)}>
            <MaterialCommunityIcons name="trash-can" size={20} color="#E53935" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>חירום ואנשי מקצוע</Text>
      </View>

      <View style={styles.topIconContainer}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="phone-alert" size={50} color="#D32F2F" />
        </View>
      </View>

      {isAdmin && (
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <MaterialCommunityIcons name="plus" size={24} color="#fff" />
          <Text style={styles.addButtonText}>הוסף איש מקצוע / חירום</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#fff" /></View>
      ) : contacts.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.noDataText}>לא הוזנו מספרי חירום.</Text>
        </View>
      ) : (
        <FlatList data={contacts} keyExtractor={(item) => item.id} renderItem={renderContactCard} contentContainerStyle={styles.listContent} />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>הוספת איש קשר</Text>
            
            <TextInput style={styles.input} placeholder="שם איש מקצוע / שירות (למשל: משטרה)" placeholderTextColor="#999" value={name} onChangeText={setName} textAlign="right" />
            <TextInput style={styles.input} placeholder="תחום (למשל: מעליות / ביוב)" placeholderTextColor="#999" value={role} onChangeText={setRole} textAlign="right" />
            <TextInput style={styles.input} placeholder="מספר טלפון" placeholderTextColor="#999" value={phone} onChangeText={setPhone} keyboardType="phone-pad" textAlign="right" />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddContact} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>שמור</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.cancelBtnText}>ביטול</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40, position: 'relative' },
  backButton: { position: 'absolute', right: 20, top: 40, zIndex: 1 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  topIconContainer: { alignItems: 'center', marginBottom: 15 },
  iconCircle: { backgroundColor: '#fff', width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  addButton: { backgroundColor: '#D32F2F', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', padding: 15, marginHorizontal: 20, borderRadius: 10, marginBottom: 10 },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginRight: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noDataText: { color: '#fff', fontSize: 18, marginTop: 10 },
  listContent: { padding: 20, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  cardInfo: { flex: 1, alignItems: 'flex-end' },
  contactName: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  contactRole: { fontSize: 14, color: '#757575', marginTop: 2, marginBottom: 5 },
  contactPhone: { fontSize: 18, color: '#3F51B5', fontWeight: 'bold' },
  actionsBox: { alignItems: 'center' },
  callButton: { backgroundColor: '#4CAF50', padding: 12, borderRadius: 30, elevation: 2 },
  deleteButton: { marginTop: 15, padding: 5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', backgroundColor: '#fff', padding: 20, borderRadius: 15, elevation: 5 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 20, color: '#333' },
  input: { backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginBottom: 15, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  modalActions: { marginTop: 10 },
  saveBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cancelBtn: { padding: 15, alignItems: 'center' },
  cancelBtnText: { color: '#E53935', fontSize: 16, fontWeight: 'bold' }
});