"use client";
import {useEffect, useRef} from "react";
import {io} from "socket.io-client";
import {useAuth} from "@/context/AuthContext";

type Handlers = Record<string, (data:any) => void>;

export function useSockets(handlers: Handlers) {
    const{user} = useAuth();
    const ref = useRef(handlers);

    useEffect(() => {
        ref.current = handlers;
    });
    
    useEffect(() => {
    if (!user) return;
    const socket =io(process.env.NEXT_PUBLIC_API_URL!, {
        auth: async (cb) => cb({token:await user.getIdToken() }),
    });
    Object.keys(ref.current).forEach((event) => 
    socket.on(event, (data) => ref.current[event](data))
    );

    return() => {
        socket.disconnect();
    };
},[user]);
}