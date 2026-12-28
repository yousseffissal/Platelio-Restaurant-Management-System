import { useDispatch, useSelector } from "react-redux";
import { ShoppingBag, X } from "lucide-react";
import {
  dismissCartNotification,
  selectCartNotification,
} from "../../store/cartSlice";
import { toast, accentIcon, iconButton } from "../clientStyles";

export default function CartNotification() {
  const { text, version } = useSelector(selectCartNotification);
  const dispatch = useDispatch();
  return text ? (
    <div className={`${toast} bottom-3 sm:bottom-6`} role="status">
      <span className={accentIcon}>
        <ShoppingBag size={22} />
      </span>
      <span className="min-w-0 flex-1 break-words">{text}</span>
      <button
        className={iconButton}
        type="button"
        aria-label="Fermer la notification"
        onClick={() => dispatch(dismissCartNotification(version))}
      >
        <X size={18} />
      </button>
    </div>
  ) : null;
}
