// Who comes or goes does so grain by grain, which the temporal anti-aliasing smooths into a fade
export const FADE = v => `if (${v} > .004 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < ${v}) discard;`;
