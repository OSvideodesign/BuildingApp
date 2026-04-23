import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, SafeAreaView, FlatList, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, addDoc, getDocs, query, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function Issues() {
  const router = useRouter();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState('');
  const [handler, setHandler] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchIssues = async () => {
    try {
      const q = query(collection(db, "issues"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const issuesList = [];
      querySnapshot.forEach((doc) => {
        issuesList.push({ id: doc.id, ...doc.data() });
      });
      setIssues(issuesList);
    } catch (error) {
      Alert.alert('שגיאה', 'לא ניתן למשוך את רשימת התקלות.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const handleAddIssue = async () => {
    if (!title || !handler) {
      Alert.alert('שגיאה', 'נא להזין לפחות את מהות התקלה והגורם המטפל.');
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "issues"), {
        title,
        cost: cost ? parseFloat(cost) : 0,
        handler,
        status: 'open', 
        createdAt: new Date().toISOString(),
      });
      
      setModalVisible(false);
      setTitle('');
      setCost('');
      setHandler('');
      fetchIssues(); 
    } catch (error) {
      Alert.alert('שגיאה', 'אירעה שגיאה בשמירת התקלה.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleIssueStatus = async (id, currentStatus) => {
    try {
      const issueRef = doc(db, "issues", id);
      await updateDoc(issueRef, {
        status: currentStatus === 'open' ? 'closed' : 'open'
      });
      fetchIssues();
    } catch (error) {
      Alert.alert('שגיאה', 'לא הצלחנו לעדכן את סטטוס התקלה.');
    }
  };

  const handleDeleteIssue = (id) => {
    const deleteAction = async () => {
      try {
        await deleteDoc(doc(db, "issues", id));
        fetchIssues();
      } catch (error) {
        Alert.alert('שגיאה', 'לא הצלחנו למחוק את התקלה.');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('למחוק תקלה זו לצמיתות?')) deleteAction();
    } else {
      Alert.alert('מחיקת תקלה', 'למחוק תקלה זו לצמיתות?', [
        { text: 'ביטול', style: 'cancel' },
        { text: 'מחק', onPress: deleteAction, style: 'destructive' }
      ]);
    }
  };

  const renderIssueCard = ({ item }) => {
    const dateStr = new Date(item.createdAt).toLocaleDateString('he-IL');
    const isOpen = item.status === 'open';
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.issueTitle}>{item.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: isOpen ? '#F57C00' : '#4CAF50' }]}>
            <Text style={styles.statusText}>{isOpen ? 'בטיפול' : 'טופל'}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>{item.handler}</Text>
            <MaterialCommunityIcons name="account-hard-hat" size={20} color="#666" style={styles.icon} />
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>₪ {item.cost}</Text>
            <MaterialCommunityIcons name="cash" size={20} color="#666" style={styles.icon} />
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>{dateStr}</Text>
            <MaterialCommunityIcons name="calendar" size={20} color="#666" style={styles.icon} />
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: isOpen ? '#4CAF50' : '#757575' }]} 
            onPress={() => toggleIssueStatus(item.id, item.status)}
          >
            <MaterialCommunityIcons name={isOpen ? "check-all" : "refresh"} size={20} color="#fff" />
            <Text style={styles.actionBtnText}>{isOpen ? 'סמן כטופל' : 'החזר לטיפול'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#E53935', flex: 0.3 }]} onPress={() => handleDeleteIssue(item.id)}>
            <MaterialCommunityIcons name="trash-can-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>ניהול תקלות</Text>
      </View>

      {/* האייקון הגדול שהוספנו */}
      <View style={styles.topIconContainer}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="tools" size={50} color="#F57C00" />
        </View>
      </View>

      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <MaterialCommunityIcons name="plus" size={24} color="#fff" />
        <Text style={styles.addButtonText}>פתיחת תקלה חדשה</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#fff" /></View>
      ) : issues.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="check-decagram" size={60} color="rgba(255,255,255,0.5)" />
          <Text style={styles.noDataText}>אין תקלות פתוחות בבניין.</Text>
        </View>
      ) : (
        <FlatList data={issues} keyExtractor={(item) => item.id} renderItem={renderIssueCard} contentContainerStyle={styles.listContent} />
      )}

      {/* Modal להוספת תקלה */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>תקלה חדשה</Text>
            
            <TextInput style={styles.input} placeholder="מהות התקלה (לדוגמה: פיצוץ צינור)" placeholderTextColor="#999" value={title} onChangeText={setTitle} textAlign="right" />
            <TextInput style={styles.input} placeholder="גורם מטפל (לדוגמה: איציק אינסטלציה)" placeholderTextColor="#999" value={handler} onChangeText={setHandler} textAlign="right" />
            <TextInput style={styles.input} placeholder="עלות משוערת / סופית (₪)" placeholderTextColor="#999" value={cost} onChangeText={setCost} keyboardType="numeric" textAlign="right" />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddIssue} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>שמור תקלה</Text>}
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
  iconCircle: { backgroundColor: '#fff', width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  addButton: { backgroundColor: '#4CAF50', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', padding: 15, marginHorizontal: 20, borderRadius: 10, marginBottom: 10 },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginRight: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noDataText: { color: '#fff', fontSize: 18, marginTop: 10 },
  listContent: { padding: 20, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3 },
  cardHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 10, marginBottom: 10 },
  issueTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', flex: 1, textAlign: 'right' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginLeft: 10 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  cardBody: { alignItems: 'flex-end', marginBottom: 15 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  infoText: { fontSize: 16, color: '#555', marginRight: 8 },
  icon: { marginLeft: 5 },
  cardActions: { flexDirection: 'row-reverse', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 15 },
  actionBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 8, flex: 0.65 },
  actionBtnText: { color: '#fff', fontWeight: 'bold', marginRight: 5, fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', backgroundColor: '#fff', padding: 20, borderRadius: 15, elevation: 5 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 20, color: '#333' },
  input: { backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginBottom: 15, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  modalActions: { marginTop: 10 },
  saveBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cancelBtn: { padding: 15, alignItems: 'center' },
  cancelBtnText: { color: '#E53935', fontSize: 16, fontWeight: 'bold' }
});