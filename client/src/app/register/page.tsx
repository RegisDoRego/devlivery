"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from 'next/navigation';


export default function Register() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const router = useRouter ();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");

    console.log({ firstName, lastName, email, password, confirmPassword})
  };

   
    return(
        <div>
            <form onSubmit={handleSubmit} >
                <input 
                type="text" 
                name="firstname" 
                id="firstname" 
                placeholder="Prénom"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                 />

                <input type="text" 
                name="lastname" 
                id="lastname" 
                placeholder="Nom"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)} 
                />

                <input type="email" 
                name="email" 
                id="email" 
                placeholder="E-mail" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                />

                <input type="text" 
                name="password" 
                id="password" 
                placeholder="Mot de passe" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                />

                <input type="text" 
                name="confirmPassword" 
                id="confirmPassword" 
                placeholder="Confirmation mot de passe" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                />
                
                <button type="submit">OK</button>
            </form>
        </div>
    )
}