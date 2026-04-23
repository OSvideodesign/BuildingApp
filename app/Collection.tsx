import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  SafeAreaView, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert, 
  Linking, 
  Modal, 
  TextInput, 
  ScrollView 
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, getDocs, doc, addDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export default function Collection() {
  const router = useRouter();
  const [tenants, setTenants] = useState([]);
  const [filteredTenants, setFilteredTenants] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  
  const [feeModalVisible, setFeeModalVisible] = useState(false);
  const [feeAmount, setFeeAmount] = useState('');
  
  const [billingModalVisible, setBillingModalVisible] = useState(false);
  const [selectedForBilling, setSelectedForBilling] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTenants = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      const list = [];
      querySnapshot.forEach((doc) => { 
        list.push({ id: doc.id, ...doc.data() }); 
      });
      list.sort((a, b) => parseInt(a.apartment || 0) - parseInt(b.apartment || 0));
      setTenants(list);
      setFilteredTenants(list);
    } catch (e) { 
      Alert.alert('שגיאה', 'לא ניתן למשוך דיירים'); 
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchTenants(); 
  }, []);

  // לוגיקת חיפוש חכמה
  useEffect(() => {
    const filtered = tenants.filter(t => 
      (t.name && t.name.includes(searchQuery)) || 
      (t.apartment && t.apartment.toString().includes(searchQuery))
    );
    setFilteredTenants(filtered);
  }, [searchQuery, tenants]);

  const confirmPayment = async () => {
    if (!paymentAmount || isNaN(parseFloat(paymentAmount))) return;
    setIsSubmitting(true);
    try {
      const amount = parseFloat(paymentAmount);
      await addDoc(collection(db, "transactions"), { 
        type: 'income', 
        amount: amount, 
        description: `תשלום ועד - דירה ${selectedTenant.apartment} (${selectedTenant.name})`, 
        createdAt: new Date().toISOString() 
      });
      
      await updateDoc(doc(db, "users", selectedTenant.id), { 
        balance: (selectedTenant.balance || 0) + amount, 
        lastPaid: new Date().toISOString() 
      });
      
      setPaymentModalVisible(false);
      fetchTenants();
      Alert.alert('הצלחה', 'התשלום נרשם');
    } catch (e) { 
      Alert.alert('שגיאה'); 
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderTenantCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.apartmentBadge}>דירה {item.apartment}</Text>
        <Text style={styles.tenantName}>{item.name}</Text>
      </View>
      
      <View style={styles.cardBody}>
        <TouchableOpacity onPress={() => Linking.openURL(`tel:${item.phone}`)} style={styles.phoneRow}>
          <MaterialCommunityIcons name="phone" size={18} color="#3F51B5" />
          <Text style={styles.phoneText}>{item.phone}</Text>
        </TouchableOpacity>
        
        <View style={{alignItems: 'flex-end'}}>
          <View style={styles.feeRow}>
            <Text style={styles.feeText}>תשלום קבוע: ₪{item.monthlyFee || 0}</Text>
            <TouchableOpacity onPress={() => { 
              setSelectedTenant(item); 
              setFeeAmount(item.monthlyFee?.toString() || ''); 
              setFeeModalVisible(true); 
            }}>
              <MaterialCommunityIcons name="pencil-outline" size={18} color="#7289DA" />
            </TouchableOpacity>
          </View>
          
          <Text style={[styles.debtText, {color: (item.balance || 0) < 0 ? '#E53935' : '#4CAF50'}]}>
            {(item.balance || 0) < 0 ? `חוב: ₪${Math.abs(item.balance)}` : `זכות: ₪${item.balance || 0}`}
          </Text>
        </View>
      </View>
      
      <TouchableOpacity 
        style={styles.payBtn} 
        onPress={() => { 
          setSelectedTenant(item); 
          setPaymentAmount(''); 
          setPaymentModalVisible(true); 
        }}
      >
        <Text style={styles.payBtnText}>רישום קבלת תשלום</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>גבייה שוטפת</Text>
      </View>

      <View style={styles.searchBarContainer}>
        <TextInput 
          style={styles.searchInput} 
          placeholder="חיפוש לפי שם או דירה..." 
          value={searchQuery} 
          onChangeText={setSearchQuery} 
          textAlign="right" 
        />
        <MaterialCommunityIcons name="magnify" size={24} color="#666" style={{marginLeft: 10}} />
      </View>

      <TouchableOpacity style={styles.globalBillBtn} onPress={() => setBillingModalVisible(true)}>
        <MaterialCommunityIcons name="format-list-checks" size={24} color="#fff" />
        <Text style={styles.globalBillBtnText}>בחר דיירים לחיוב חודשי</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#fff" />
      ) : (
        <FlatList 
          data={filteredTenants} 
          keyExtractor={item => item.id} 
          renderItem={renderTenantCard} 
          contentContainerStyle={{padding: 15}} 
        />
      )}

      {/* מודל תשלום */}
      <Modal visible={paymentModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>דירה {selectedTenant?.apartment} - {selectedTenant?.name}</Text>
            <TextInput 
              style={styles.input} 
              placeholder="סכום בש״ח" 
              value={paymentAmount} 
              onChangeText={setPaymentAmount} 
              keyboardType="numeric" 
              textAlign="center" 
              autoFocus 
            />
            <TouchableOpacity style={styles.saveBtn} onPress={confirmPayment} disabled={isSubmitting}>
              <Text style={styles.saveBtnText}>אשר תשלום</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setPaymentModalVisible(false)}>
              <Text style={styles.cancelText}>ביטול</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* מודל הגדרת תשלום קבוע */}
      <Modal visible={feeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>הגדרת תשלום קבוע - דירה {selectedTenant?.apartment}</Text>
            <TextInput 
              style={styles.input} 
              value={feeAmount} 
              onChangeText={setFeeAmount} 
              keyboardType="numeric" 
              textAlign="center" 
              autoFocus 
            />
            <TouchableOpacity style={styles.saveBtn} onPress={async () => {
               await updateDoc(doc(db, "users", selectedTenant.id), { monthlyFee: parseFloat(feeAmount) });
               setFeeModalVisible(false); 
               fetchTenants();
            }}>
              <Text style={styles.saveBtnText}>שמור</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setFeeModalVisible(false)}>
              <Text style={styles.cancelText}>ביטול</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* מודל חיוב מרוכז */}
      <Modal visible={billingModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, {maxHeight: '80%'}]}>
            <Text style={styles.modalTitle}>בחר את מי לחייב החודש</Text>
            <ScrollView>
              {tenants.filter(t => t.monthlyFee > 0).map(t => (
                <TouchableOpacity 
                  key={t.id} 
                  style={styles.billingRow} 
                  onPress={() => setSelectedForBilling(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id])}
                >
                  <Text>דירה {t.apartment} - {t.name} (₪{t.monthlyFee})</Text>
                  <MaterialCommunityIcons 
                    name={selectedForBilling.includes(t.id) ? "checkbox-marked" : "checkbox-blank-outline"} 
                    size={28} 
                    color="#4CAF50" 
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity 
              style={[styles.saveBtn, {backgroundColor: '#E53935'}]} 
              onPress={async () => {
                 setIsSubmitting(true);
                 await Promise.all(selectedForBilling.map(id => 
                   updateDoc(doc(db, "users", id), { 
                     balance: (tenants.find(u => u.id === id).balance || 0) - tenants.find(u => u.id === id).monthlyFee 
                   })
                 ));
                 setBillingModalVisible(false); 
                 fetchTenants(); 
                 Alert.alert('בוצע', 'הדיירים חויבו בהצלחה'); 
                 setIsSubmitting(false);
              }} 
              disabled={isSubmitting}
            >
              <Text style={styles.saveBtnText}>חייב את הנבחרים</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setBillingModalVisible(false)}>
              <Text style={styles.cancelText}>סגור</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#3F51B5' 
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 20, 
    paddingTop: 40 
  },
  backButton: { 
    position: 'absolute', 
    right: 20, 
    top: 40 
  },
  title: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: '#fff' 
  },
  searchBarContainer: { 
    flexDirection: 'row-reverse', 
    alignItems: 'center', 
    backgroundColor: '#fff', 
    marginHorizontal: 15, 
    paddingHorizontal: 15, 
    borderRadius: 10, 
    height: 50, 
    marginBottom: 10 
  },
  searchInput: { 
    flex: 1, 
    fontSize: 16, 
    color: '#333' 
  },
  globalBillBtn: { 
    backgroundColor: '#E53935', 
    flexDirection: 'row-reverse', 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 15, 
    marginHorizontal: 15, 
    borderRadius: 10, 
    marginBottom: 10 
  },
  globalBillBtnText: { 
    color: '#fff', 
    fontSize: 16, 
    fontWeight: 'bold', 
    marginRight: 10 
  },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 15, 
    padding: 15, 
    marginBottom: 15 
  },
  cardHeader: { 
    flexDirection: 'row-reverse', 
    justifyContent: 'space-between', 
    borderBottomWidth: 1, 
    borderBottomColor: '#eee', 
    paddingBottom: 10 
  },
  apartmentBadge: { 
    backgroundColor: '#3F51B5', 
    color: '#fff', 
    paddingHorizontal: 10, 
    paddingVertical: 4, 
    borderRadius: 10, 
    fontSize: 12, 
    fontWeight: 'bold' 
  },
  tenantName: { 
    fontSize: 18, 
    fontWeight: 'bold' 
  },
  cardBody: { 
    flexDirection: 'row-reverse', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginVertical: 10 
  },
  phoneRow: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  phoneText: { 
    marginLeft: 5, 
    color: '#3F51B5', 
    fontWeight: 'bold' 
  },
  feeRow: { 
    flexDirection: 'row-reverse', 
    alignItems: 'center', 
    marginBottom: 4 
  },
  feeText: { 
    fontSize: 13, 
    color: '#555', 
    marginLeft: 5 
  },
  debtText: { 
    fontWeight: 'bold', 
    fontSize: 15 
  },
  payBtn: { 
    backgroundColor: '#4CAF50', 
    padding: 12, 
    borderRadius: 8, 
    alignItems: 'center' 
  },
  payBtnText: { 
    color: '#fff', 
    fontWeight: 'bold' 
  },
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  modalContent: { 
    width: '85%', 
    backgroundColor: '#fff', 
    padding: 25, 
    borderRadius: 20 
  },
  modalTitle: { 
    textAlign: 'center', 
    fontWeight: 'bold', 
    fontSize: 18, 
    marginBottom: 15 
  },
  input: { 
    backgroundColor: '#f5f5f5', 
    padding: 15, 
    borderRadius: 10, 
    marginBottom: 20, 
    fontSize: 24, 
    fontWeight: 'bold', 
    borderWidth: 1, 
    borderColor: '#ddd' 
  },
  saveBtn: { 
    backgroundColor: '#4CAF50', 
    padding: 15, 
    borderRadius: 10, 
    alignItems: 'center' 
  },
  saveBtnText: { 
    color: '#fff', 
    fontWeight: 'bold' 
  },
  cancelText: { 
    textAlign: 'center', 
    marginTop: 15, 
    color: 'red' 
  },
  billingRow: { 
    flexDirection: 'row-reverse', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 10, 
    borderBottomWidth: 1, 
    borderBottomColor: '#eee' 
  }
});