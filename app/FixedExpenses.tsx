import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, SafeAreaView, TextInput, TouchableOpacity, FlatList, ActivityIndicator, Alert, Modal, Platform } from 'react-native';
import { MaterialCommunityIcons, FontAwesome } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, getDoc, query, where } from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';

const monthNames = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const currentYear = new Date().getFullYear();

export default function FixedExpenses() {
  const router = useRouter();
  const [expenses, setExpenses] = useState([]);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editId, setEditId] = useState('');
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const [payModalVisible, setPayModalVisible] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editPaidModalVisible, setEditPaidModalVisible] = useState(false);

  const fetchRoleAndExpenses = async () => {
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

      const querySnapshot = await getDocs(collection(db, 'fixedExpenses'));
      const expensesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExpenses(expensesData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchRoleAndExpenses();
    }, [])
  );

  const handleAddExpense = async () => {
    if (!name || !amount) return;
    try {
      await addDoc(collection(db, 'fixedExpenses'), { name, amount: Number(amount), paidMonthsData: {} });
      setName('');
      setAmount('');
      fetchRoleAndExpenses();
    } catch (error) {
      Alert.alert('שגיאה', 'לא הצלחנו להוסיף');
    }
  };

  const handleDelete = (id) => {
    const performDelete = async () => {
      try {
        await deleteDoc(doc(db, 'fixedExpenses', id));
        fetchRoleAndExpenses();
      } catch (error) {
        Alert.alert('שגיאה', 'לא הצלחנו למחוק');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('האם אתה בטוח שברצונך למחוק את ההוצאה הקבועה הזו?')) {
        performDelete();
      }
    } else {
      Alert.alert('מחיקה', 'האם אתה בטוח שברצונך למחוק?', [
        { text: 'ביטול', style: 'cancel' },
        { text: 'מחק', style: 'destructive', onPress: performDelete }
      ]);
    }
  };

  const handleUpdateExpense = async () => {
    if (!editName || !editAmount) return;
    try {
      await updateDoc(doc(db, 'fixedExpenses', editId), { name: editName, amount: Number(editAmount) });
      setIsEditModalVisible(false);
      fetchRoleAndExpenses();
    } catch (error) { Alert.alert('שגיאה בעדכון'); }
  };

  const openPayModal = (expense, month) => {
    setSelectedExpense(expense);
    setSelectedMonth(month);
    setPayAmount(expense.amount.toString());
    setPayModalVisible(true);
  };

  const openEditPaidModal = (expense, month, currentPaidAmount) => {
    setSelectedExpense(expense);
    setSelectedMonth(month);
    setPayAmount(currentPaidAmount.toString());
    setEditPaidModalVisible(true);
  };

  const handleConfirmPayment = async () => {
    if (!payAmount) return;
    setIsSubmitting(true);
    try {
      const monthKey = `${selectedMonth} ${currentYear}`;
      const finalAmount = parseFloat(payAmount);

      await addDoc(collection(db, "transactions"), {
        type: 'expense',
        amount: finalAmount,
        description: `${selectedExpense.name} - חודש ${selectedMonth} לשנת ${currentYear}`,
        createdAt: new Date().toISOString(),
        fixedExpenseId: selectedExpense.id,
        monthKey: monthKey
      });

      const expenseRef = doc(db, 'fixedExpenses', selectedExpense.id);
      const newPaidData = { ...(selectedExpense.paidMonthsData || {}) };
      newPaidData[monthKey] = finalAmount;
      await updateDoc(expenseRef, { paidMonthsData: newPaidData });

      setPayModalVisible(false);
      fetchRoleAndExpenses();
    } catch (error) {
      Alert.alert('שגיאה', 'לא הצלחנו לרשום את התשלום');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdatePaidPayment = async () => {
    if (!payAmount) return;
    setIsSubmitting(true);
    try {
      const monthKey = `${selectedMonth} ${currentYear}`;
      const finalAmount = parseFloat(payAmount);

      const q = query(collection(db, "transactions"), 
        where("fixedExpenseId", "==", selectedExpense.id), 
        where("monthKey", "==", monthKey)
      );
      const snapshot = await getDocs(q);
      
      const updatePromises = [];
      snapshot.forEach((d) => {
        updatePromises.push(updateDoc(doc(db, "transactions", d.id), { amount: finalAmount }));
      });
      await Promise.all(updatePromises);

      const expenseRef = doc(db, 'fixedExpenses', selectedExpense.id);
      const newPaidData = { ...(selectedExpense.paidMonthsData || {}) };
      newPaidData[monthKey] = finalAmount;
      await updateDoc(expenseRef, { paidMonthsData: newPaidData });

      setEditPaidModalVisible(false);
      fetchRoleAndExpenses();
      if (Platform.OS !== 'web') Alert.alert('עודכן', 'הסכום עודכן בהצלחה');
    } catch (error) {
      Alert.alert('שגיאה', 'לא הצלחנו לעדכן');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelPayment = async () => {
    const performDelete = async () => {
      setIsSubmitting(true);
      try {
        const monthKey = `${selectedMonth} ${currentYear}`;
        
        const q = query(collection(db, "transactions"), 
          where("fixedExpenseId", "==", selectedExpense.id), 
          where("monthKey", "==", monthKey)
        );
        const snapshot = await getDocs(q);
        const deletePromises = [];
        snapshot.forEach((d) => {
          deletePromises.push(deleteDoc(doc(db, "transactions", d.id)));
        });
        await Promise.all(deletePromises);

        const expenseRef = doc(db, 'fixedExpenses', selectedExpense.id);
        const newPaidData = { ...(selectedExpense.paidMonthsData || {}) };
        delete newPaidData[monthKey];
        await updateDoc(expenseRef, { paidMonthsData: newPaidData });

        setEditPaidModalVisible(false);
        fetchRoleAndExpenses();
      } catch (error) {
        Alert.alert('שגיאה', 'לא הצלחנו למחוק');
      } finally {
        setIsSubmitting(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`האם למחוק את התשלום לחודש ${selectedMonth}? (זה ימחק אותו גם מדוח התנועות)`)) {
        performDelete();
      }
    } else {
      Alert.alert('ביטול תשלום', `האם למחוק את התשלום לחודש ${selectedMonth}? (זה ימחק אותו גם מדוח התנועות)`, [
        { text: 'חזור', style: 'cancel' },
        { text: 'מחק תשלום', style: 'destructive', onPress: performDelete }
      ]);
    }
  };

  const renderExpenseCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        {isAdmin && (
          <View style={styles.adminActions}>
            <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
              <FontAwesome name="trash" size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              setEditId(item.id); setEditName(item.name); setEditAmount(item.amount.toString()); setIsEditModalVisible(true);
            }} style={styles.editBtn}>
              <FontAwesome name="pencil" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardAmount}>סכום רגיל: ₪{item.amount}</Text>
        </View>
      </View>
      
      <Text style={styles.monthsTitle}>מעקב תשלומים - {currentYear}</Text>
      <View style={styles.monthsGrid}>
        {monthNames.map((m) => {
          const monthKey = `${m} ${currentYear}`;
          const isPaid = item.paidMonthsData && item.paidMonthsData[monthKey];
          
          return (
            <TouchableOpacity
              key={monthKey}
              style={[styles.monthBox, isPaid ? styles.monthPaid : styles.monthUnpaid]}
              onPress={() => {
                if (isPaid && isAdmin) {
                  openEditPaidModal(item, m, item.paidMonthsData[monthKey]);
                } else if (!isPaid && isAdmin) {
                  openPayModal(item, m);
                }
              }}
              activeOpacity={isAdmin ? 0.7 : 1}
            >
              <Text style={[styles.monthText, isPaid && {color: '#fff', fontSize: 10}]}>{m}</Text>
              {isPaid ? (
                <Text style={styles.paidAmountText}>₪{item.paidMonthsData[monthKey]}</Text>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>הוצאות קבועות</Text>
      </View>

      {isAdmin && (
        <View style={styles.inputContainer}>
          <TextInput style={styles.input} placeholder="שם ההוצאה (לדוגמה: ניקיון)" placeholderTextColor="#999" value={name} onChangeText={setName} textAlign="right" />
          <TextInput style={styles.input} placeholder="סכום (₪)" placeholderTextColor="#999" value={amount} onChangeText={setAmount} keyboardType="numeric" textAlign="right" />
          <TouchableOpacity style={styles.addButton} onPress={handleAddExpense}>
            <Text style={styles.addButtonText}>הוסף הוצאה למעקב</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#fff" style={{marginTop: 20}} />
      ) : (
        <FlatList data={expenses} keyExtractor={(item) => item.id} renderItem={renderExpenseCard} contentContainerStyle={styles.listContent} />
      )}

      {/* מודל עריכת הוצאה (שם וסכום בסיס) */}
      <Modal visible={isEditModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>עריכת פרטי הוצאה</Text>
            <TextInput style={styles.input} value={editName} onChangeText={setEditName} textAlign="right" />
            <TextInput style={styles.input} value={editAmount} onChangeText={setEditAmount} keyboardType="numeric" textAlign="right" />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#4CAF50' }]} onPress={handleUpdateExpense}>
                <Text style={styles.addButtonText}>שמור</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#f44336', marginLeft: 10 }]} onPress={() => setIsEditModalVisible(false)}>
                <Text style={styles.addButtonText}>ביטול</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* מודל תשלום של חודש ספציפי */}
      <Modal visible={payModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>אישור תשלום לחודש {selectedMonth}</Text>
            <Text style={{textAlign: 'center', marginBottom: 15}}>הסכום ירד מהקופה בדו"ח התנועות</Text>
            <TextInput style={[styles.input, {fontSize: 24, textAlign: 'center', fontWeight: 'bold'}]} value={payAmount} onChangeText={setPayAmount} keyboardType="numeric" />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#E53935' }]} onPress={handleConfirmPayment} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.addButtonText}>אשר ושייך לקופה</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#757575', marginLeft: 10 }]} onPress={() => setPayModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.addButtonText}>ביטול</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* מודל עריכה לחודש שכבר שולם */}
      <Modal visible={editPaidModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>עדכון תשלום - {selectedMonth}</Text>
            <Text style={{textAlign: 'center', marginBottom: 15, color: '#666'}}>כאן תוכל לשנות את הסכום או לבטל את התשלום לחלוטין</Text>
            <TextInput style={[styles.input, {fontSize: 24, textAlign: 'center', fontWeight: 'bold'}]} value={payAmount} onChangeText={setPayAmount} keyboardType="numeric" />
            
            <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 10}}>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#4CAF50' }]} onPress={handleUpdatePaidPayment} disabled={isSubmitting}>
                <Text style={styles.addButtonText}>עדכן סכום</Text>
              </TouchableOpacity>
            </View>
            
            <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 10}}>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#E53935' }]} onPress={handleCancelPayment} disabled={isSubmitting}>
                <Text style={styles.addButtonText}>מחק תשלום</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.addButton, { flex: 1, backgroundColor: '#757575', marginLeft: 10 }]} onPress={() => setEditPaidModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.addButtonText}>סגור</Text>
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
  listContent: { padding: 15, paddingBottom: 40 },
  inputContainer: { backgroundColor: '#fff', marginHorizontal: 15, padding: 15, borderRadius: 12, elevation: 5, marginBottom: 15 },
  input: { backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginBottom: 10, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  addButton: { backgroundColor: '#3F51B5', padding: 15, borderRadius: 8, alignItems: 'center' },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 15, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 10, marginBottom: 15 },
  adminActions: { flexDirection: 'row' },
  editBtn: { backgroundColor: '#FF9800', padding: 8, borderRadius: 8, marginLeft: 5 },
  deleteBtn: { backgroundColor: '#f44336', padding: 8, borderRadius: 8 },
  cardInfo: { flex: 1, alignItems: 'flex-end' },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  cardAmount: { fontSize: 14, color: '#666', marginTop: 2 },
  monthsTitle: { fontSize: 14, fontWeight: 'bold', color: '#3F51B5', textAlign: 'right', marginBottom: 10 },
  monthsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'flex-start' },
  monthBox: { width: '23%', margin: '1%', paddingVertical: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  monthUnpaid: { backgroundColor: '#f9f9f9', borderColor: '#ddd' },
  monthPaid: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  monthText: { fontSize: 12, color: '#555', marginBottom: 2 },
  paidAmountText: { fontSize: 13, fontWeight: 'bold', color: '#fff' },
  modalOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 20 },
  modalContent: { backgroundColor: '#fff', padding: 25, borderRadius: 15, elevation: 5 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 10, color: '#333' },
  modalActions: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginTop: 10 }
});