import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, ScrollView, Dimensions, Linking } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const ActionButton = ({ title, icon, color, onPress, subTitle }) => (
  <TouchableOpacity 
    style={[styles.card, { backgroundColor: color }]} 
    onPress={onPress}
    activeOpacity={0.8}
  >
    <MaterialCommunityIcons name={icon} size={32} color="#fff" />
    <Text style={styles.cardTitle}>{title}</Text>
    {subTitle && <Text style={styles.cardSubTitle}>{subTitle}</Text>}
  </TouchableOpacity>
);

export default function Dashboard({ navigation }) {
  const [currentDate, setCurrentDate] = useState('');

  // סנכרון התאריך להיום
  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toLocaleDateString('he-IL'); // פורמט ישראלי: DD.MM.YYYY
    setCurrentDate(formattedDate);
  }, []);

  // פונקציה לפתיחת וואטסאפ (סעיף 9)
  const openWhatsApp = () => {
    // אפשר להחליף את זה בלינק הזמנה לקבוצה: Linking.openURL('https://chat.whatsapp.com/YOUR_INVITE_LINK');
    const msg = "שלום דיירי הנגב 4, הודעה מאת ועד הבית:";
    Linking.openURL(`whatsapp://send?text=${msg}`).catch(() => {
      alert('נראה שוואטסאפ לא מותקן על המכשיר');
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateText}>{currentDate} 📅</Text>
          </View>
          <Text style={styles.welcomeText}>שלום, ועד הבית 👋</Text>
          <Text style={styles.buildingInfo}>ניהול בניין: ועד הבית</Text>
          <Text style={styles.buildingInfo}>הנגב 4, מגדל העמק</Text>
        </View>

        {/* תקציר מצב קופה (סעיף 8 - הכנה) */}
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceTitle}>יתרה בקופה</Text>
          <Text style={styles.balanceAmount}>₪ 0</Text>
        </View>

        {/* Grid Section */}
        <View style={styles.grid}>
          <ActionButton 
            title="+ הכנסה" 
            icon="plus-circle-outline" 
            color="#4CAF50" 
            onPress={() => navigation.navigate('Income')} 
          />
          <ActionButton 
            title="גבייה שוטפת" 
            icon="currency-usd" 
            color="#7289DA" 
            onPress={() => navigation.navigate('Collection')} 
          />
          <ActionButton 
            title="שליחת הודעה" 
            icon="whatsapp" 
            color="#25D366" 
            onPress={openWhatsApp} 
          />
          <ActionButton 
            title="+ הוצאה" 
            icon="cart-outline" 
            color="#E53935" 
            onPress={() => navigation.navigate('Expense')} 
          />
          <ActionButton 
            title="גבייה מיוחדת" 
            icon="bullhorn-outline" 
            color="#2C5F91" 
            onPress={() => navigation.navigate('SpecialCollection')} 
          />
          <ActionButton 
            title="תקלות" 
            icon="tools" 
            color="#F57C00" 
            onPress={() => navigation.navigate('Issues')} 
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#3F51B5',
  },
  scrollContent: {
    padding: 20,
    alignItems: 'center',
  },
  header: {
    width: '100%',
    alignItems: 'flex-end',
    marginBottom: 20,
    marginTop: 20,
  },
  dateBadge: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 10,
  },
  dateText: {
    color: '#fff',
    fontSize: 14,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'right',
  },
  buildingInfo: {
    fontSize: 18,
    color: '#E0E0E0',
    textAlign: 'right',
  },
  balanceContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    width: '100%',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  balanceTitle: {
    color: '#E0E0E0',
    fontSize: 16,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
  },
  card: {
    width: (width - 60) / 2,
    height: 110,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
  },
});