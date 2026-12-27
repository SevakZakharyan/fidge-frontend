"use client";

import React, { useEffect, useRef, useState } from "react";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { makeStore } from "@/redux/store";
import { persistStore } from "redux-persist";

export default function StoreProvider({ children }: { children: React.ReactNode }) {
  const storeRef = useRef(makeStore());
  const persistor = useRef(persistStore(storeRef.current));
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return (
    <Provider store={storeRef.current}>
      <PersistGate persistor={persistor.current}>{children}</PersistGate>
    </Provider>
  );
}
