// Each cut reuses a construction, then changes the guides in head space.
// Both collections are available to everyone through the studio controls.
export const styles={
  female:{
    long:['Long waves','long'],straight:['Long straight','long'],beach:['Loose curls','long'],
    shoulder:['Shoulder layers','long'],curtain:['Curtain fringe','long'],
    bob:['Wavy bob','bob'],page:['Blunt fringe','bob'],lob:['Long bob','bob'],
    pixie:['Pixie','sweep'],tucked:['Tucked bob','bob'],
    pony:['High ponytail','bun'],low:['Low ponytail','bun'],braid:['Plait','bun'],
    bun:['Top knot','bun'],chignon:['Low bun','bun']
  },
  male:{
    crop:['Crop','crop'],bald:['Shaved','bald'],curls:['Short curls','curls'],
    sweep:['Side part','sweep'],part:['Centre part','sweep'],back:['Swept back','sweep'],
    quiff:['Quiff','sweep'],fade:['Curly fade','curls'],surfer:['Earlobe waves','bob'],
    crew:['Crew cut','crop']
  }
};
export const cuts={...styles.female,...styles.male};
