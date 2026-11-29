import React, { useState } from 'react';
import { auth } from '../firebase/config';
import { useAuthState } from 'react-firebase-hooks/auth';
import { signOut, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { Alert, Container, Typography } from '@mui/material';
import Button from 'react-bootstrap/Button';

const provider = new GoogleAuthProvider();

// The user closed or replaced the popup themselves, so there's nothing to report
const POPUP_DISMISSED_CODES = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

const AuthWrapper = ({ children }) => {
    const [user, loading, error] = useAuthState(auth);
    const [signInError, setSignInError] = useState(null);

    const handleSignIn = async () => {
        setSignInError(null);
        try {
            await signInWithPopup(auth, provider);
        } catch (err) {
            if (POPUP_DISMISSED_CODES.includes(err.code)) {
                return;
            }
            console.error(err);
            setSignInError(err.code === 'auth/popup-blocked'
                ? 'The sign-in popup was blocked. Allow popups for this site and try again.'
                : 'Sign-in failed. Please try again.');
        }
    };

    if (loading) {
        return <div>Loading Authentication...</div>;
    }
  
    if (error) {
        return <div>Error: {error.message}</div>;
    }

    return (
        <>
            {user ? (
                <Container>
                    <header>
                        <Typography variant="h5" gutterBottom>
                            Welcome, {user.displayName}
                        </Typography>
                        <Button variant="outline-secondary" size="sm" onClick={() => signOut(auth)}>Log Out</Button>
                    </header>
                </Container>
            ): (
                <Container>
                    <div className="login-container">
                        <h2>Please Login To Manage Your Tasks</h2>
                        {signInError && (
                            <Alert severity="error" onClose={() => setSignInError(null)} sx={{ mb: 1 }}>
                                {signInError}
                            </Alert>
                        )}
                        <Button variant="primary" onClick={handleSignIn}>
                        Sign in with Google
                        </Button>
                    </div>
                </Container>
            )}
            {children}
        </>
    );
}

export default AuthWrapper;