import { useEffect, useState }
  from 'react';

import {
  getProfile
} from '../services/user.service';

import {
  getToken,
  logout
} from '../services/auth.service';


export default function useAuth() {

  const [user, setUser] =
    useState(null);

  const [loading, setLoading] =
    useState(true);


  // LOAD USER
  useEffect(() => {

    loadUser();

  }, []);


  const loadUser =
    async () => {

      try {

        const token =
          getToken();

        if (!token) {

          setLoading(false);
          return;
        }

        const data =
          await getProfile();

        setUser(data.user);

      } catch (error) {

        console.error(error);

        logout();

      } finally {

        setLoading(false);
      }
    };


  // LOGOUT USER
  const handleLogout =
    () => {

      logout();

      setUser(null);
    };


  return {

    user,

    loading,

    isAuthenticated:
      !!user,

    logout:
      handleLogout
  };
}