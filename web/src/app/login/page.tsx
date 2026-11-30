"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<unknown>) => {
    setError("");
    try {
      await fn();
      router.replace("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  };

  return (
    <main className="mx-auto mt-24 max-w-sm space-y-3 p-6">
      <h1 className="text-2xl font-semibold">
        {isSignup ? "Create account" : "Sign in"}
      </h1>
      <input
        className="w-full rounded border p-2"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="w-full rounded border p-2"
        type="password"
        placeholder="Password (6+ characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        className="w-full rounded bg-black p-2 text-white"
        onClick={() =>
          run(() =>
            (isSignup ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
              auth,
              email,
              password
            )
          )
        }
      >
        {isSignup ? "Sign up" : "Sign in"}
      </button>
      <button
        className="w-full rounded border p-2"
        onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}
      >
        Continue with Google
      </button>
      <button className="text-sm underline" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? "Have an account? Sign in" : "New here? Create an account"}
      </button>
    </main>
  );
}