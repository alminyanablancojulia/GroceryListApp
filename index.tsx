import { createClient } from '@supabase/supabase-js';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator, Button, Card, Paragraph, TextInput, Title } from 'react-native-paper';

const SUPABASE_URL = 'https://jigxzvmofizvkhevqgyy.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppZ3h6dm1vZml6dmtoZXZxZ3l5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMDkwNjIsImV4cCI6MjA3NzU4NTA2Mn0.o9WH9NIlCiEjS6gukYOAHFBm4cdaf60Kjv_M8ImmFaU';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [screen, setScreen] = useState('auth');
  const [lists, setLists] = useState([]);
  const [currentList, setCurrentList] = useState(null);
  const [listItems, setListItems] = useState([]);
  const [newListName, setNewListName] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemBrand, setNewItemBrand] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('');

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user && screen === 'lists') {
      fetchLists();
    }
  }, [user, screen]);

  useEffect(() => {
    if (currentList) {
      fetchListItems();
    }
  }, [currentList]);

  const checkUser = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      console.log('User logged in:', user.id);
      setUser(user);
      setScreen('lists');
    } else {
      console.log('No user logged in');
    }
  } catch (error) {
    console.error('Error checking user:', error);
  }
};

  const handleSignUp = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) throw error;
      Alert.alert('Success', 'Account created! Please log in.');
      setEmail('');
      setPassword('');
    } catch (error) {
      Alert.alert('Sign up error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      setUser(data.user);
      setScreen('lists');
      setEmail('');
      setPassword('');
    } catch (error) {
      Alert.alert('Login error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setScreen('auth');
    setLists([]);
    setCurrentList(null);
  };

  const fetchLists = async () => {
  try {
    console.log('Fetching lists for user:', user.id);
    const { data, error } = await supabase
      .from('grocery_lists')
      .select('*')
      .eq('owner_id', user.id);
    
    console.log('Fetched data:', data);
    console.log('Error:', error);
    
    if (error) throw error;
    setLists(data || []);
  } catch (error) {
    console.error('Error fetching lists:', error);
  }
};

  const createList = async () => {
    if (!newListName.trim()) {
      Alert.alert('Error', 'Please enter a list name');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase
        .from('grocery_lists')
        .insert([{ name: newListName, owner_id: user.id }]);
      if (error) throw error;
      setNewListName('');
      fetchLists();
      Alert.alert('Success', 'List created!');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteList = async (listId) => {
    Alert.alert('Delete List', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            const { error } = await supabase
              .from('grocery_lists')
              .delete()
              .eq('id', listId);
            if (error) throw error;
            fetchLists();
            Alert.alert('Success', 'List deleted');
          } catch (error) {
            Alert.alert('Error', error.message);
          }
        },
      },
    ]);
  };

  const fetchListItems = async () => {
    try {
      const { data, error } = await supabase
        .from('list_items')
        .select('*, products(*)')
        .eq('list_id', currentList.id);
      if (error) throw error;
      setListItems(data || []);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const addItemToList = async () => {
    if (!newItemName.trim() || !newItemBrand.trim() || !newItemCategory.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const { data: productData, error: productError } = await supabase
        .from('products')
        .insert([{
          name: newItemName,
          brand: newItemBrand,
          category: newItemCategory,
          supermarket: 'Mercadona',
        }])
        .select();
      if (productError) throw productError;

      const { error: itemError } = await supabase
        .from('list_items')
        .insert([{
          list_id: currentList.id,
          product_id: productData[0].id,
        }]);
      if (itemError) throw itemError;

      setNewItemName('');
      setNewItemBrand('');
      setNewItemCategory('');
      fetchListItems();
      Alert.alert('Success', 'Item added!');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleItemChecked = async (itemId, checked) => {
    try {
      const { error } = await supabase
        .from('list_items')
        .update({ checked: !checked })
        .eq('id', itemId);
      if (error) throw error;
      fetchListItems();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const deleteListItem = async (itemId) => {
    try {
      const { error } = await supabase
        .from('list_items')
        .delete()
        .eq('id', itemId);
      if (error) throw error;
      fetchListItems();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  if (screen === 'auth') {
    return (
      <View style={styles.container}>
        <Title style={styles.title}>Grocery List App</Title>
        <Card style={styles.card}>
          <Card.Content>
            <TextInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              autoCapitalize="none"
            />
            <TextInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
            />
            {loading ? (
              <ActivityIndicator animating={true} />
            ) : (
              <>
                <Button
                  mode="contained"
                  onPress={handleLogin}
                  style={styles.button}
                >
                  Log In
                </Button>
                <Button
                  mode="outlined"
                  onPress={handleSignUp}
                  style={styles.button}
                >
                  Sign Up
                </Button>
              </>
            )}
          </Card.Content>
        </Card>
      </View>
    );
  }

  if (screen === 'lists' && !currentList) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Title>My Lists</Title>
          <Button mode="text" onPress={handleLogout}>
            Log Out
          </Button>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <TextInput
              label="New List Name"
              value={newListName}
              onChangeText={setNewListName}
              style={styles.input}
            />
            <Button
              mode="contained"
              onPress={createList}
              loading={loading}
              style={styles.button}
            >
              Create List
            </Button>
          </Card.Content>
        </Card>

        <ScrollView style={styles.listContainer}>
          {lists.length === 0 ? (
            <Text style={styles.emptyText}>No lists yet. Create one!</Text>
          ) : (
            lists.map((list) => (
              <Card key={list.id} style={styles.listCard}>
                <Card.Content>
                  <Title>{list.name}</Title>
                </Card.Content>
                <Card.Actions>
                  <Button onPress={() => setCurrentList(list)}>Open</Button>
                  <Button onPress={() => deleteList(list.id)}>Delete</Button>
                </Card.Actions>
              </Card>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  if (currentList) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Title>{currentList.name}</Title>
          <Button mode="text" onPress={() => setCurrentList(null)}>
            Back
          </Button>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Add Item</Text>
            <TextInput
              label="Product Name"
              value={newItemName}
              onChangeText={setNewItemName}
              style={styles.input}
            />
            <TextInput
              label="Brand"
              value={newItemBrand}
              onChangeText={setNewItemBrand}
              style={styles.input}
            />
            <TextInput
              label="Category"
              value={newItemCategory}
              onChangeText={setNewItemCategory}
              style={styles.input}
            />
            <Button
              mode="contained"
              onPress={addItemToList}
              loading={loading}
              style={styles.button}
            >
              Add Item
            </Button>
          </Card.Content>
        </Card>

        <ScrollView style={styles.listContainer}>
          {listItems.length === 0 ? (
            <Text style={styles.emptyText}>No items yet. Add one!</Text>
          ) : (
            listItems.map((item) => (
              <Card key={item.id} style={styles.itemCard}>
                <Card.Content>
                  <Title>{item.products.name}</Title>
                  <Paragraph>{item.products.brand}</Paragraph>
                  <Paragraph style={styles.category}>{item.products.category}</Paragraph>
                </Card.Content>
                <Card.Actions>
                  <Button
                    onPress={() => toggleItemChecked(item.id, item.checked)}
                  >
                    {item.checked ? '✓ Done' : 'Mark Done'}
                  </Button>
                  <Button onPress={() => deleteListItem(item.id)}>Delete</Button>
                </Card.Actions>
              </Card>
            ))
          )}
        </ScrollView>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    marginBottom: 16,
    textAlign: 'center',
  },
  card: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  listCard: {
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  itemCard: {
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#f0f0f0',
  },
  button: {
    marginTop: 8,
  },
  listContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  category: {
    fontSize: 12,
    color: '#666',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 14,
    color: '#999',
  },
});