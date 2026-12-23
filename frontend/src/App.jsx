import { Suspense } from "react";
import { RouterProvider } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./store/store";
import router from "./routers/router";
import CartUnloadGuard from "./client/components/CartUnloadGuard";
import { LoaderCircle } from "lucide-react";

export default function App() {
  return (
    <Provider store={store}>
      <CartUnloadGuard />
      <Suspense
        fallback={
          <div className="grid min-h-screen place-items-center bg-white">
            <LoaderCircle
              className="animate-spin text-client-primary"
              size={28}
              aria-label="Chargement"
            />
          </div>
        }
      >
        <RouterProvider router={router} />
      </Suspense>
    </Provider>
  );
}
