import { useEffect, useState } from 'react';
import { pb } from '../lib/pb';

export function useAuth() {
    const [user, setUser] = useState(pb.authStore.record);

    useEffect(() => {
        const unsubscribe = pb.authStore.onChange((token, record) => {
            setUser(record);
        });
        return () => unsubscribe();
    }, []);

    const isLoggedIn = pb.authStore.isValid;

    const canCreateThread =
        isLoggedIn &&
        user?.approved === true &&
        user?.banned === false &&
        Boolean(user?.username);

    return { isLoggedIn, user, canCreateThread };
}