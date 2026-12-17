// Même projet Firebase que Foatch (« foatch-29f8d ») : un seul compte pour les deux apps.
// Ces valeurs ne sont pas secrètes : la sécurité vient des règles Firestore (firestore.rules).
export const firebaseConfig = {
  apiKey: 'AIzaSyDy4q_ylxnvG5qcuen64Ii45MgegQPhwbs',
  authDomain: 'foatch-29f8d.firebaseapp.com',
  projectId: 'foatch-29f8d',
  storageBucket: 'foatch-29f8d.firebasestorage.app',
  messagingSenderId: '443969581758',
  appId: '1:443969581758:web:09ddbfd63173e72a0ca4ef'
};

// Comptes administrateurs de WOOB (catalogue de machines et d'exercices, tickets, utilisateurs).
// Mets la même adresse dans firestore.rules (fonction isWoobAdmin), puis publie les règles.
export const ADMIN_EMAILS = [];
