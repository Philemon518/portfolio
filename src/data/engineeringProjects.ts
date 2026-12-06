export const hydrogenProject = {
  title: 'Hydrogen Engine',
  photos: [
    { src: '/engineering/arc-hho-generator.jpg', alt: 'My hydrogen-and-oxygen generator', caption: 'Electrolysis Fuel Cell' },
    { src: '/engineering/helicopter-engine.png', alt: 'The small helicopter combustion engine used in the project', caption: 'Helicopter Engine' },
  ],
  paragraphs: [
    'Driven by my passion for sustainability and alternative energy, I independently developed a hydrogen generator as an experimental engineering project to explore the potential of hydrogen as an alternative fuel source.',
    'The project involved applying principles of physics, chemistry, and engineering to investigate hydrogen production through electrolysis and its potential applications in combustion systems.',
    'Inspired by the environmental values I developed at United World College, this project reflects my curiosity about sustainable energy solutions and my commitment to translating theoretical knowledge into practical experimentation.',
  ],
  tags: ['Sustainable Energy', 'Mechanical Engineering', 'Electrochemistry', 'Experimental Physics', 'Research & Development'],
};

export const crvProject = {
  title: '2001 Honda CR-V Restoration',
  photos: [
    { src: '/engineering/crv-1732.webp', alt: 'The CR-V valvetrain exposed during repairs', caption: 'Inside the Honda B20Z2 Engine' },
    { src: '/engineering/crv-1829.webp', alt: 'My restored 2001 Honda CR-V parked at night', caption: 'After passing inspection' },
  ],
  paragraphs: [
    'An independent automotive restoration and engineering project focused on restoring, maintaining, and improving the performance, reliability, and drivability of a 2001 Honda CR-V.',
    'Through hands-on diagnostics, mechanical repairs, and component replacements, I developed a practical understanding of automotive engineering, mechanical systems, and systematic problem-solving.',
    'The project involved identifying mechanical and electrical faults, researching solutions, evaluating component compatibility, sourcing cost-effective replacement parts, and independently executing repairs. It reflects my first-principles approach to problem-solving, resourcefulness, and willingness to develop expertise beyond my academic disciplines.',
  ],
  tags: ['Automotive Engineering', 'Mechanical Systems', 'Diagnostics', 'Systems Optimization', 'Cost Management', 'Hands-on Engineering'],
  repairs: [
    ['Suspension and handling', 'Complete suspension replacement, front and rear sway bar links, right lower control arm, left strut fork, and wheels.'],
    ['Engine and ignition', 'Valve cover gasket, spark plugs, spark plug wiring, and cold air intake.'],
    ['Exhaust system', 'Muffler replacement and exhaust manifold gasket replacement.'],
    ['Electrical systems', 'Electrical fault diagnosis and blown fuse replacement.'],
    ['Preventive maintenance', 'Transmission fluid, engine oil, coolant, and brake fluid replacement. Removed a lot of rust to prevent further rotting.'],
  ],
  outcome: 'Successfully passed New York State vehicle inspection following the 10 month restoration project.',
};

export const engineeringProjects = { hydrogen: hydrogenProject, crv: crvProject };
export type EngineeringId = keyof typeof engineeringProjects;
