import { Hero } from "@/components/home/Hero";
import { Services } from "@/components/home/Services";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ProjectList } from "@/components/home/ProjectList";

export default function Home() {
  return (
    <>
      <Hero />
      <Services />
      <HowItWorks />
      <ProjectList />
    </>
  );
}
