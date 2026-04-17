import { reactive } from 'vue';

const state = reactive({
  user: null,
  isLoggedIn: false
});

export const userStore = {
  state,

  setUser(user) {
    state.user = user;
    state.isLoggedIn = true;
    localStorage.setItem('userId', user.id);
    localStorage.setItem('user', JSON.stringify(user));
  },

  clearUser() {
    state.user = null;
    state.isLoggedIn = false;
    localStorage.removeItem('userId');
    localStorage.removeItem('user');
  },

  loadUser() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        state.user = user;
        state.isLoggedIn = true;
      } catch (e) {
        this.clearUser();
      }
    }
  },

  isAdmin() {
    return state.user?.role === 'admin';
  }
};