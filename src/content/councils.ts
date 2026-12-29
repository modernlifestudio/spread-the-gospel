/** Spread the Gospel 1.3.0: playable Church councils. History is told in our own words; each question names the Church's teaching. British English. */
import type { ScenarioId } from './data';

export type CouncilId = 'jerusalem' | 'nicaea' | 'constantinople' | 'ephesus' | 'chalcedon' | 'trent' | 'vatican2';

export interface CouncilPosition {
  label: string;
  /** True for the position the council defined as the Church's teaching. Exactly one per question. */
  orthodox: boolean;
  /** Shown after the choice: who held this view, or what it means. */
  note: string;
}
export interface CouncilQuestion { question: string; positions: CouncilPosition[]; /** The Church's teaching, stated plainly after the choice. */ teaching: string; }
export interface CouncilDef {
  id: CouncilId; name: string; year: number; years: string; place: string;
  intro: string;
  questions: CouncilQuestion[];
  /** Closing line when the council's decisions follow the Church's teaching. */
  outcome: string;
  scenarios: ScenarioId[];
}

const HISTORIC: ScenarioId[] = ['campaign', 'apostles', 'americas', 'asia'];

export const COUNCILS: CouncilDef[] = [
  {
    id: 'jerusalem', name: 'Council of Jerusalem', year: 49, years: 'About AD 49', place: 'Jerusalem', scenarios: ['campaign', 'apostles'],
    intro: 'Believers from the Pharisees say that converts from the nations must be circumcised and keep the Law of Moses. The apostles and elders gather in Jerusalem to decide.',
    questions: [
      {
        question: 'Must believers from the nations be circumcised and keep the Law of Moses to be saved?',
        positions: [
          { label: 'Yes. Every believer must be circumcised and keep the whole Law.', orthodox: false, note: 'This was the view of some believers from the party of the Pharisees.' },
          { label: 'No. God gives the Holy Spirit to the nations, and all are saved by the grace of the Lord Jesus.', orthodox: true, note: 'Peter recalled that God made no distinction, cleansing their hearts by faith.' },
          { label: 'Only after many years of keeping the whole Law first.', orthodox: false, note: 'The council did not impose a period of keeping the Law.' },
        ],
        teaching: 'The council decided that believers from the nations are not bound to circumcision. All are saved by the grace of the Lord Jesus (Acts 15:11).',
      },
      {
        question: 'What should the letter to the churches ask of these believers?',
        positions: [
          { label: 'That each church decide for itself, with no shared guidance.', orthodox: false, note: 'The apostles and elders sent one letter to keep the churches united.' },
          { label: 'That they abstain from food offered to idols, from blood, from what is strangled and from sexual immorality.', orthodox: true, note: 'These few requests helped Jewish and Gentile believers live together.' },
          { label: 'That they keep every commandment of the Law of Moses.', orthodox: false, note: 'The letter said to lay no greater burden than these essentials.' },
        ],
        teaching: 'The letter asked them to abstain only from what had been sacrificed to idols, from blood, from what is strangled and from unchastity, laying no greater burden (Acts 15:28-29).',
      },
    ],
    outcome: 'The decision is read out in Antioch, and the believers rejoice at the encouragement.',
  },
  {
    id: 'nicaea', name: 'Council of Nicaea', year: 325, years: 'AD 325', place: 'Nicaea', scenarios: ['campaign', 'apostles'],
    intro: 'Arius, a priest of Alexandria, teaches that the Son is a creature. The Emperor Constantine calls the bishops together at Nicaea to settle the dispute.',
    questions: [
      {
        question: 'Who is the Son?',
        positions: [
          { label: 'The highest creature, made by the Father: there was a time when he was not.', orthodox: false, note: 'This was the teaching of Arius.' },
          { label: 'A holy man whom God adopted as his son.', orthodox: false, note: 'This adoptionist view was not the faith handed down by the apostles.' },
          { label: 'True God from true God, begotten, not made, of one being with the Father.', orthodox: true, note: 'The bishops confessed the Son as consubstantial with the Father.' },
        ],
        teaching: 'The Council of Nicaea confessed that the Son is true God from true God, begotten, not made, consubstantial with the Father, and condemned the teaching of Arius.',
      },
      {
        question: 'How should the Church hand on this faith?',
        positions: [
          { label: 'In a shared creed that bishops everywhere can teach and confess.', orthodox: true, note: 'The Nicene Creed became the common confession of the faith.' },
          { label: 'By letting each bishop use his own words, even if they deny the Son\'s divinity.', orthodox: false, note: 'Without a shared confession the dispute would continue.' },
          { label: 'By avoiding any creed, so that every opinion is left open.', orthodox: false, note: 'The Church has always handed on a definite rule of faith.' },
        ],
        teaching: 'The council set out the faith in the Creed of Nicaea, so that the Church could confess with one voice that the Son is God.',
      },
    ],
    outcome: 'The Creed of Nicaea is carried back to the churches as the common confession of faith.',
  },
  {
    id: 'constantinople', name: 'First Council of Constantinople', year: 381, years: 'AD 381', place: 'Constantinople', scenarios: ['campaign', 'apostles'],
    intro: 'Some still deny the Nicene faith, and others question whether the Holy Spirit is truly God. The bishops gather in Constantinople.',
    questions: [
      {
        question: 'Who is the Holy Spirit?',
        positions: [
          { label: 'A power of God, but not a divine person.', orthodox: false, note: 'Some, later called Pneumatomachi, denied the Spirit\'s divinity.' },
          { label: 'The Lord and giver of life, worshipped and glorified with the Father and the Son.', orthodox: true, note: 'The council confessed the Spirit as fully God.' },
          { label: 'A creature, the first made by the Son.', orthodox: false, note: 'This view treated the Spirit as less than God.' },
        ],
        teaching: 'The First Council of Constantinople confessed the Holy Spirit as the Lord and giver of life, who proceeds from the Father and is worshipped and glorified together with the Father and the Son.',
      },
      {
        question: 'What should the council say about the faith of Nicaea?',
        positions: [
          { label: 'Set it aside and begin again.', orthodox: false, note: 'The council did not abandon Nicaea.' },
          { label: 'Confirm the Nicene faith and complete its confession of the Holy Spirit.', orthodox: true, note: 'The creed we call Nicene-Constantinopolitan comes from this faith.' },
          { label: 'Leave the question of the Son open once more.', orthodox: false, note: 'The divinity of the Son had been defined at Nicaea.' },
        ],
        teaching: 'The council confirmed the faith of Nicaea and completed the Creed with its confession of the Holy Spirit.',
      },
    ],
    outcome: 'The churches receive a fuller Creed, confessing the Father, the Son and the Holy Spirit.',
  },
  {
    id: 'ephesus', name: 'Council of Ephesus', year: 431, years: 'AD 431', place: 'Ephesus', scenarios: ['campaign', 'apostles'],
    intro: 'Nestorius, bishop of Constantinople, objects to calling Mary the Mother of God. Cyril of Alexandria defends the unity of Christ. The bishops meet at Ephesus.',
    questions: [
      {
        question: 'May Mary be called the Mother of God?',
        positions: [
          { label: 'No. She is mother only of the man, and the Word of God is joined to him separately.', orthodox: false, note: 'This was the position associated with Nestorius.' },
          { label: 'Yes. Mary is Theotokos, God-bearer, because the one she bore is God the Son made flesh.', orthodox: true, note: 'The people of Ephesus rejoiced when the council proclaimed Mary as Theotokos.' },
          { label: 'No. She is the mother of a prophet only.', orthodox: false, note: 'This denies that Jesus is the Son of God.' },
        ],
        teaching: 'The Council of Ephesus proclaimed Mary as Theotokos, the Mother of God, because the one born of her is truly God.',
      },
      {
        question: 'Is Christ one person?',
        positions: [
          { label: 'No. There are two persons, one divine and one human, joined by favour.', orthodox: false, note: 'Dividing Christ into two persons was rejected.' },
          { label: 'Christ only seemed to be human.', orthodox: false, note: 'This denies the real humanity of Christ.' },
          { label: 'Yes. The eternal Son and the man Jesus Christ are one and the same person.', orthodox: true, note: 'The council confessed the union of God and man in one person.' },
        ],
        teaching: 'The council confessed that Christ is one person, the eternal Son of God who truly became man.',
      },
    ],
    outcome: 'The faithful welcome the council\'s confession that Mary is the Mother of God.',
  },
  {
    id: 'chalcedon', name: 'Council of Chalcedon', year: 451, years: 'AD 451', place: 'Chalcedon', scenarios: ['campaign', 'apostles'],
    intro: 'Eutyches teaches that after the union Christ has only one nature. The bishops gather at Chalcedon, where they receive the Tome of Pope Leo on the two natures of Christ.',
    questions: [
      {
        question: 'How are the divine and human natures of Christ united?',
        positions: [
          { label: 'The human nature is absorbed into the divine, so Christ has only one nature.', orthodox: false, note: 'This was the teaching associated with Eutyches.' },
          { label: 'In one person, without confusion, change, division or separation.', orthodox: true, note: 'The council received the Tome of Pope Leo.' },
          { label: 'The two natures belong to two separate persons.', orthodox: false, note: 'This repeats the error rejected at Ephesus.' },
        ],
        teaching: 'The Council of Chalcedon confessed one and the same Christ in two natures, without confusion, without change, without division and without separation.',
      },
      {
        question: 'Is Christ fully God and fully man?',
        positions: [
          { label: 'He is God, and his humanity is only an appearance.', orthodox: false, note: 'The Church confesses that the Word truly became flesh.' },
          { label: 'Yes. He is true God and true man, one and the same Son.', orthodox: true, note: 'Each nature keeps what is proper to it.' },
          { label: 'He is a man in whom God dwells, but not God himself.', orthodox: false, note: 'This denies that Christ is true God.' },
        ],
        teaching: 'The council taught that Christ is fully God and fully man, the same Son, known in two natures.',
      },
    ],
    outcome: 'The Definition of Chalcedon guides the Church\'s confession of Christ for centuries to come.',
  },
  {
    id: 'trent', name: 'Council of Trent', year: 1545, years: '1545–1563', place: 'Trent', scenarios: HISTORIC,
    intro: 'As the Reformation spreads, the Church gathers a council at Trent to set out Catholic teaching clearly and to renew the life of the Church.',
    questions: [
      {
        question: 'Where does the Church receive the Gospel?',
        positions: [
          { label: 'In Scripture alone, with no binding Tradition.', orthodox: false, note: 'The reformers taught Scripture alone.' },
          { label: 'In sacred Scripture and in the apostolic Tradition, received with equal devotion and reverence.', orthodox: true, note: 'The council spoke of the Gospel handed on in written books and unwritten traditions.' },
          { label: 'In private revelations alone.', orthodox: false, note: 'Private revelations do not replace Scripture and Tradition.' },
        ],
        teaching: 'The Council of Trent taught that the Gospel is contained in the written books and the unwritten traditions, received with equal devotion and reverence.',
      },
      {
        question: 'How is a sinner justified?',
        positions: [
          { label: 'By human effort alone, without grace.', orthodox: false, note: 'No one can be justified by their own works without grace.' },
          { label: 'By God\'s grace, through faith, as a gift that truly renews the person inwardly.', orthodox: true, note: 'Grace comes first; faith, hope and charity grow together.' },
          { label: 'By a faith that leaves the person unchanged and needs no charity.', orthodox: false, note: 'The council taught that justification renews the inner person, who receives faith, hope and charity.' },
        ],
        teaching: 'The council taught that justification is God\'s gracious gift, received through faith, by which the sinner is truly made righteous and renewed.',
      },
      {
        question: 'What are the sacraments?',
        positions: [
          { label: 'Only reminders, which do not themselves give grace.', orthodox: false, note: 'This view was rejected by the council.' },
          { label: 'There are only two, and the others are human customs.', orthodox: false, note: 'The council defined seven sacraments instituted by Christ.' },
          { label: 'Seven sacred signs instituted by Christ, which give the grace they signify.', orthodox: true, note: 'The sacraments are Baptism, Confirmation, the Eucharist, Penance, Anointing of the Sick, Holy Orders and Matrimony.' },
        ],
        teaching: 'The council taught that there are seven sacraments instituted by Jesus Christ, and that they confer the grace they signify.',
      },
    ],
    outcome: 'The decrees of Trent renew preaching, the formation of priests and the care of parishes.',
  },
  {
    id: 'vatican2', name: 'Second Vatican Council', year: 1962, years: '1962–1965', place: 'Rome', scenarios: HISTORIC,
    intro: 'Pope John XXIII opens the Second Vatican Council in Rome. Bishops from every continent gather to renew the Church and to share the Gospel with the modern world.',
    questions: [
      {
        question: 'How should the sacred liturgy be celebrated?',
        positions: [
          { label: 'With the full, conscious and active participation of all the faithful.', orthodox: true, note: 'This is the aim set out in the Constitution on the Sacred Liturgy.' },
          { label: 'By setting aside the sacred rites for gatherings with no sacramental centre.', orthodox: false, note: 'The council renewed the liturgy while keeping its sacred character.' },
          { label: 'By keeping the faithful as silent spectators.', orthodox: false, note: 'The council asked that the faithful take their proper part.' },
        ],
        teaching: 'The council taught that the full, conscious and active participation of the faithful is the aim to be considered before all else in reforming the liturgy.',
      },
      {
        question: 'What is the Church\'s duty towards the modern world?',
        positions: [
          { label: 'To withdraw from the world and say nothing to it.', orthodox: false, note: 'The council called the Church to serve the human family.' },
          { label: 'To read the signs of the times and share the hope of the Gospel, upholding the dignity of every person.', orthodox: true, note: 'This is the spirit of Gaudium et Spes.' },
          { label: 'To follow the world\'s judgements even when they contradict the Gospel.', orthodox: false, note: 'The Church reads the signs of the times in the light of the Gospel.' },
        ],
        teaching: 'The council taught that the Church must read the signs of the times, share the joys and hopes of the human family and proclaim the dignity of every person.',
      },
      {
        question: 'How should the Church regard other Christians and religious freedom?',
        positions: [
          { label: 'Treat every religion as the same, with no mission to proclaim Christ.', orthodox: false, note: 'The council kept the Church\'s duty to proclaim Christ to all.' },
          { label: 'Seek the unity of Christians in truth and charity, and hold that no one should be forced to act against conscience in religion.', orthodox: true, note: 'These are the teachings of Unitatis Redintegratio and Dignitatis Humanae.' },
          { label: 'Hold that faith may be imposed by force.', orthodox: false, note: 'The council taught that the act of faith must be free.' },
        ],
        teaching: 'The council called for the unity of Christians and taught that no one is to be forced to act against conscience in religious matters.',
      },
    ],
    outcome: 'The council\'s documents renew the liturgy, the Church\'s mission and her dialogue with the world.',
  },
];

export const COUNCIL_BY_ID = Object.fromEntries(COUNCILS.map((c) => [c.id, c])) as Record<CouncilId, CouncilDef>;
