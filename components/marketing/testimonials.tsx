import { CalendarDays, CarFront, Headset, Layers3 } from "lucide-react";

type FeatureCopy = {
  title: string;
  description: string;
};

type Props = {
  messages: {
    eyebrow: string;
    title: string;
    description: string;
    vehicle: FeatureCopy;
    catalog: FeatureCopy;
    support: FeatureCopy;
    experience: FeatureCopy;
  };
};

export default function Testimonials({ messages }: Props) {
  const features = [
    {
      icon: CarFront,
      ...messages.vehicle,
    },
    {
      icon: Layers3,
      ...messages.catalog,
    },
    {
      icon: Headset,
      ...messages.support,
    },
    {
      icon: CalendarDays,
      ...messages.experience,
    },
  ];

  return (
    <section className="bg-background py-20 border-t border-border">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-accent mb-3 block">
            {messages.eyebrow}
          </span>
          <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4 tracking-tight">
            {messages.title}
          </h2>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            {messages.description}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="bg-card rounded-2xl p-7 shadow-default border border-border hover:shadow-hover hover:border-accent/30 transition-all duration-300 group flex flex-col h-full"
              >
                <div className="flex items-center justify-between mb-7">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 text-accent flex items-center justify-center transition-colors duration-300 group-hover:bg-accent group-hover:text-accent-foreground">
                    <Icon size={24} strokeWidth={1.7} />
                  </div>
                  <span className="text-xs font-bold tracking-widest text-muted-foreground/60">
                    0{index + 1}
                  </span>
                </div>

                <h3 className="text-base font-bold text-foreground mb-3">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed flex-grow">
                  {feature.description}
                </p>
                <div className="mt-6 h-1 w-10 rounded-full bg-accent/30 transition-all duration-300 group-hover:w-16 group-hover:bg-accent" />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
