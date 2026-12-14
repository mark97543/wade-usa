/**
 * Lightweight PocketBase permission hook for forum & ride posting checks.
 *
 * Mirrors the server-side PocketBase Create rules:
 *   - Signed in (`pb.authStore.isValid`)
 *   - `user.approved === true`
 *   - `user.banned === false`
 *   - Non-empty `user.username`
 *
 * NOTE: UI checks here only hide buttons for better UX; PocketBase API rules
 * remain the authoritative security enforcement layer.
 */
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

    /** True when the current rider meets all PocketBase requirements to post content. */
    const canCreateThread =
        isLoggedIn &&
        user?.approved === true &&
        user?.banned === false &&
        Boolean(user?.username);

    return { isLoggedIn, user, canCreateThread };
}
