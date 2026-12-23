import type { PageText } from '../core/paper.models.ts';

export const SAMPLE_ID = 'sample';
export const SAMPLE_TITLE = 'Short naps and missed alarms on night shifts';
export const SAMPLE_NOTE = 'Invented text written for this demo. Not a real study.';

/** An invented paper with mistakes planted for the agent to find. */
export const SAMPLE_PAGES: PageText[] = [
  {
    page: 1,
    blocks: [
      'Abstract',
      'Operators who watch industrial alarms at night miss more of them towards the end of a shift. We tested whether a 20-minute nap at 3 a.m. lowers the number of missed alarms. In a field study with 24 operators, naps reduced missed alarms by 31%. We conclude that short naps prevent accidents in control rooms.',
      '1 Introduction',
      'Night work goes against the body clock. Attention drops in the early morning hours, and the drop is largest between 3 and 5 a.m. In control rooms this matters, because most alarms are harmless and a tired operator learns to ignore them.',
      'Earlier work looked at naps in laboratories, where the tasks were short and the participants were students. Little is known about real shifts, where a nap has to fit between handovers and somebody must cover the desk.',
    ],
  },
  {
    page: 2,
    blocks: [
      '2 Method',
      'Twenty-two operators from two plants took part for four weeks. In weeks one and two they worked as usual. In weeks three and four they could nap for 20 minutes at 3 a.m. in a quiet room next to the control room.',
      'The control system logged every alarm and the time of the response. An alarm counted as missed when nobody responded within 90 seconds. Operators also rated their sleepiness once an hour on a scale from 1 to 9.',
      'During the nap a colleague from the day team covered the desk. The colleague was rested and handled about one alarm in eight during the weeks with naps.',
      '3 Results',
      'Operators missed 4.2% of alarms in the weeks without naps and 2.9% in the weeks with naps. The difference was largest after 4 a.m. Sleepiness ratings fell from 6.1 to 4.8 on average.',
      'Five operators said they could not fall asleep in the quiet room. Their results did not differ from those of the operators who slept.',
    ],
  },
  {
    page: 3,
    blocks: [
      '4 Discussion',
      'A short nap was followed by fewer missed alarms and lower sleepiness. The effect lasted until the end of the shift, about three hours after the nap. This agrees with laboratory studies that found better attention after naps of 10 to 30 minutes.',
      'Resting without sleep may be enough. If so, plants could offer a quiet break instead of a bed, which is easier to organise and to accept for managers.',
      '5 Limitations',
      'The weeks with naps always came after the weeks without them, so operators may simply have improved with practice. The study covered two plants with similar alarm systems, and no accident happened in either period.',
      '6 Conclusion',
      'Twenty minutes of rest at 3 a.m. went together with about a third fewer missed alarms. A study with a random order of weeks and more plants should come next.',
    ],
  },
];

export const SAMPLE_NOTES: { query: string; quote: string; body: string }[] = [
  {
    query: 'conclusion about accidents',
    quote: 'We conclude that short naps prevent accidents in control rooms.',
    body: 'This goes further than the data. The study counted missed alarms, and page 3 says no accident happened in either period.',
  },
  {
    query: 'number of operators',
    quote: 'Twenty-two operators from two plants took part for four weeks.',
    body: 'The abstract says 24 operators. Did two drop out? The paper should say so.',
  },
  {
    query: 'who covered the desk during naps',
    quote: 'The colleague was rested and handled about one alarm in eight during the weeks with naps.',
    body: 'A possible second cause: a rested person answered some of the alarms. Were those alarms left out of the results?',
  },
  {
    query: 'statistical test of the difference',
    quote: 'The difference was statistically significant (p < 0.01).',
    body: 'Strong evidence for the effect.',
  },
  {
    query: 'missed alarms with and without naps',
    quote: 'Operators missed 4.2% of alarms in the weeks without naps and 2.9% in the weeks with naps.',
    body: 'This matches the 31% in the abstract (1.3 of 4.2). In absolute terms it is 1.3 percentage points, and no test or interval is given.',
  },
  {
    query: 'operators who did not sleep',
    quote: 'Their results did not differ from those of the operators who slept.',
    body: 'Interesting: if resting works as well as sleeping, the nap itself may not be the cause. Five people are too few to tell.',
  },
  {
    query: 'order of the weeks',
    quote: 'The weeks with naps always came after the weeks without them, so operators may simply have improved with practice.',
    body: 'The most important limitation. It belongs in the abstract, next to the main result.',
  },
];
