import { LoaderCircle } from "lucide-react";

const LOGOS = {
    "full-light": { file: "platelio.png", width: 2490, height: 745 },
    "full-dark": { file: "platelio-dark.png", width: 2508, height: 745 },
    "wordmark-light": { file: "platelio-typo.png", width: 2296, height: 496 },
    "wordmark-dark": { file: "platelio-typo-dark.png", width: 2296, height: 496 },
    icon: { file: "platelio-icon.png", width: 745, height: 745 }
};

export default function BrandLogo({
    variant = "full-dark",
    className = "",
    alt = "Platelio"
}) {
    const logo = LOGOS[variant] || LOGOS["full-dark"];

    return (
        <img
            src={`${import.meta.env.BASE_URL}Logos/${logo.file}`}
            alt={alt}
            width={logo.width}
            height={logo.height}
            className={`block shrink-0 object-contain ${className}`}
            draggable={false}
        />
    );
}

export function BrandLoader() {
    return (
        <div
            role="status"
            aria-label="Chargement"
            className="flex min-h-screen flex-col items-center justify-center gap-5 bg-platelio-background p-6"
        >
            <BrandLogo variant="icon" className="h-20 w-20" />

            <LoaderCircle
                size={26}
                aria-hidden="true"
                className="animate-spin text-platelio-primary"
            />
        </div>
    );
}
