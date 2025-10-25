import Image from "next/image";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function SignUpPage() {
  const signInImage = PlaceHolderImages.find(
    (image) => image.id === "sign-in-background"
  );

  return (
    <div className="w-full min-h-screen bg-background lg:grid lg:grid-cols-2">
      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <SignUpForm />
      </div>
      <div className="hidden bg-muted lg:block relative">
        {signInImage && (
          <Image
            src={signInImage.imageUrl}
            alt={signInImage.description}
            fill
            sizes="50vw"
            className="object-cover"
            priority
            data-ai-hint={signInImage.imageHint}
          />
        )}
         <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      </div>
    </div>
  );
}
