import { portfolioItems, type CameraPreset, type ItemId } from './portfolioItems';

type Point = [number, number, number];

export interface TourChapter {
  id: ItemId;
  label: string;
  side: 'left' | 'right';
  category: string;
  title: string;
  body: string;
  tags: string[];
  action: string;
  camera: CameraPreset;
  landing: Point;
  focus?: 'arc';
}

export const guidedTour: TourChapter[] = [
  {
    id: 'juggernog', label: 'Juggernog', side: 'left', category: 'A LITTLE ABOUT ME',
    title: 'Curiosity comes first.',
    body: 'I grew up in Hong Kong, between languages and cultures. I’ve always been drawn to things that take a little figuring out — from the puzzles in Call of Duty Zombies to the physics behind everyday life.',
    tags: ['Hong Kong raised', 'Always curious'], action: 'A little more about me',
    camera: { ...portfolioItems.juggernog.camera, fov: 29 }, landing: [-6.15, 3.66, -6.78],
  },
  {
    id: 'plate-hk', label: 'Hong Kong', side: 'right', category: 'WHERE IT STARTED',
    title: 'A wider world.',
    body: 'At Li Po Chun United World College, I lived and learned alongside students from 94 nationalities. A quantum technology programme at HKUST took that curiosity into qubits, computing, and the physics behind them.',
    tags: ['UWC scholar', 'Quantum technology'], action: 'Explore my education',
    camera: { ...portfolioItems['plate-hk'].camera, fov: 27 }, landing: [6.7, 4.86, -0.70],
  },
  {
    id: 'projects', label: 'Iron Man', side: 'left', category: 'MAKING & EXPERIMENTING',
    title: 'An idea, made real.',
    body: 'Iron Man sent me down a rabbit hole of electrolysis and electromagnetism. Years later, I built a hydrogen-and-oxygen generator and experimented with running a small engine. A childhood question became a hands-on engineering project.',
    tags: ['Electrolysis', 'Physical prototyping'], action: 'Open the engineering project',
    camera: { position: [2.63, 2.9, 10.35], target: [2.79, 1.95, 7.81], fov: 34 },
    landing: [2.79, 2.40, 7.81], focus: 'arc',
  },
  {
    id: 'coffee', label: 'Coffee HL', side: 'right', category: 'BUILDING WITH OTHERS',
    title: 'Small beginnings. Real impact.',
    body: 'Two classmates and I started Coffee HL with a moka pot and an idea: turn our school’s coffee breaks into support for charity. We grew the menu, improved the equipment, and donated $500 along the way.',
    tags: ['Student-run business', '$500 donated'], action: 'Read the Coffee HL story',
    camera: { ...portfolioItems.coffee.camera, fov: 37 }, landing: [-4.28, 2.11, -6.02],
  },
  {
    id: 'plate-no', label: 'Norway', side: 'left', category: 'LEARNING ON THE JOB',
    title: 'Learning by doing.',
    body: 'My gap year took me to Moss, Norway, for a year as an Operations and Logistics Intern at BCC STI. I helped manage event storage, led rigging and teardown work, and introduced AI-assisted sorting to make equipment easier to find.',
    tags: ['Moss, Norway', 'Operations & teamwork'], action: 'Explore the internship',
    camera: { ...portfolioItems['plate-no'].camera, fov: 38 }, landing: [4.35, 4.99, -0.70],
  },
  {
    id: 'laptop', label: 'Laptop', side: 'right', category: 'IDEAS INTO SOFTWARE',
    title: 'Built to be useful.',
    body: 'JimBo helps people find their feet in the gym. Roya Link makes learning resources more accessible across languages. I build software around problems I care about, from the first sketch to the systems behind the screen.',
    tags: ['Six project folders', 'Interactive demos', 'Full-stack development'], action: 'Open the laptop & try the demos',
    camera: { position: [0.93, 1.75, 10.99], target: [0.86, 1.46, 8.32], fov: 20 }, landing: [0.86, 1.98, 8.32],
  },
  {
    id: 'stlawrence', label: 'St. Lawrence', side: 'left', category: 'GOING DEEPER',
    title: 'Questions worth pursuing.',
    body: 'I’m studying physics and computer science at St. Lawrence University. It’s where I’m building the foundations to connect scientific questions with practical engineering — and finding new questions to work on.',
    tags: ['Physics + computer science', 'Class of 2029'], action: 'More about my studies',
    camera: portfolioItems.stlawrence.camera, landing: [8.48, 3.70, 2.15],
  },
  {
    id: 'plate-ny', label: 'New York', side: 'right', category: 'MAKING THE ABSTRACT TANGIBLE',
    title: 'Math you can hold.',
    body: 'As a Calculus 3 teaching assistant, I design and print physical models of mathematical functions. With Blender and Bambu Lab printers, a shape on a screen becomes something students can turn around in their hands.',
    tags: ['Teaching assistant', 'Blender + 3D printing'], action: 'Explore the teaching work',
    camera: { ...portfolioItems['plate-ny'].camera, fov: 27 }, landing: [1.7, 5.02, -0.70],
  },
  {
    id: 'crv', label: 'The CR-V', side: 'left', category: 'AUTOMOTIVE RESTORATION',
    title: 'Keep making. Keep moving.',
    body: 'I spent ten months restoring my 2001 Honda CR-V, from the suspension and ignition to the exhaust and electrical systems. It passed New York State vehicle inspection.',
    tags: ['Hands-on engineering', 'Vehicle restoration'], action: 'A closer look at the CR-V',
    camera: { position: [-6.5, 3.7, 6.9], target: [1.35, 1.4, -0.15], fov: 40 }, landing: [1.35, 3.12, -0.15],
  },
];

/** Curved transit corridors keep the camera clear of the car, table and overhead beam. */
export const tourCorridors: [Point, Point][] = [
  [[-5.5, 4.15, 4.0], [6.8, 5.10, 4.2]],
  [[6.6, 4.90, 6.1], [3.5, 4.00, 10.4]],
  [[-6.2, 4.00, 7.0], [-5.5, 3.70, -3.2]],
  [[-2.6, 4.70, -3.1], [4.4, 5.15, 4.1]],
  [[6.3, 4.60, 6.4], [0.8, 3.00, 11.1]],
  [[-0.6, 3.80, 7.0], [3.0, 4.10, 4.0]],
  [[2.7, 4.10, 3.5], [2.0, 4.90, 3.5]],
  [[-2.5, 4.90, 5.4], [-5.8, 3.70, 5.6]],
];
