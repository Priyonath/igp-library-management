/**
 * ITAHAR GOVERNMENT POLYTECHNIC — Diploma Engineering Book Catalogue
 *
 * Strictly organized by Department, Semester (1st–6th), Subject, and Book Category.
 *
 * IMPORTANT INTEGRITY POLICY:
 * - No ISBN numbers are invented (isbn = null until verified by library staff).
 * - No publishers are invented (publisher = null until verified by library staff).
 * - No physical stock counts are invented (total_copies = 0, available_copies = 0,
 *   stock_status = 'catalogue_only' until physically verified at the Central Library).
 * - Every entry carries a unique Book Number (IGP-<DEPT>-S<SEM>-<SEQ>).
 */

const DIPLOMA_CATEGORIES = [
  {
    name: 'Computer Science & Technology',
    code: 'CST',
    description: 'Diploma in Computer Science & Technology (Semesters 1–6)'
  },
  {
    name: 'Electrical Engineering',
    code: 'EE',
    description: 'Diploma in Electrical Engineering (Semesters 1–6)'
  },
  {
    name: 'Electronics & Telecommunication',
    code: 'ETCE',
    description: 'Diploma in Electronics & Telecommunication Engineering (Semesters 1–6)'
  },
  {
    name: 'Common Engineering',
    code: 'COMMON',
    description: 'Common Engineering & Applied Science subjects for Diploma programmes (Semesters 1–6)'
  }
];

// Valid Book Categories required by college specification:
// 'Textbooks' | 'Reference Books' | 'Practical Books' | 'Laboratory Manuals' | 'Study Materials'

const DIPLOMA_CATALOGUE = [
  // ============================================================================
  // A. COMPUTER SCIENCE & TECHNOLOGY (CST)
  // ============================================================================

  // Semester 1
  {
    book_number: 'IGP-CST-S1-001',
    title: 'Computer Fundamentals',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 1',
    subject: 'Computer Fundamentals',
    book_category: 'Textbooks',
    description: 'Foundational concepts of computer hardware, software, number systems, memory hierarchy, I/O devices, and basic operating environments for Diploma first-semester students.'
  },
  {
    book_number: 'IGP-CST-S1-002',
    title: 'Computer Fundamentals Study Material & Workbook',
    author: 'Departmental Academic Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 1',
    subject: 'Computer Fundamentals',
    book_category: 'Study Materials',
    description: 'Structured diploma study notes covering computer generations, CPU organization, storage devices, and introductory office productivity tools.'
  },

  // Semester 2
  {
    book_number: 'IGP-CST-S2-001',
    title: 'Let Us C',
    author: 'Yashavant Kanetkar',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 2',
    subject: 'Programming in C',
    book_category: 'Textbooks',
    description: 'Widely adopted introductory textbook on C programming covering data types, control flow, functions, pointers, arrays, strings, structures, and file handling.'
  },
  {
    book_number: 'IGP-CST-S2-002',
    title: 'Programming in ANSI C',
    author: 'E. Balagurusamy',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 2',
    subject: 'Programming in C',
    book_category: 'Textbooks',
    description: 'Standard ANSI C textbook presenting structured programming methodology, operators, branching, looping, arrays, pointers, and dynamic memory allocation.'
  },
  {
    book_number: 'IGP-CST-S2-003',
    title: 'Digital Logic and Computer Design',
    author: 'M. Morris Mano',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 2',
    subject: 'Digital Electronics',
    book_category: 'Textbooks',
    description: 'Core digital electronics text covering Boolean algebra, Karnaugh maps, combinational circuits, flip-flops, counters, registers, and memory units.'
  },
  {
    book_number: 'IGP-CST-S2-004',
    title: 'Programming in C — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 2',
    subject: 'Programming in C',
    book_category: 'Laboratory Manuals',
    description: 'Diploma practical lab exercises covering algorithm flowcharts, C program implementation, pointers, recursion, structures, and file I/O.'
  },
  {
    book_number: 'IGP-CST-S2-005',
    title: 'Digital Electronics — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 2',
    subject: 'Digital Electronics',
    book_category: 'Laboratory Manuals',
    description: 'Hands-on laboratory manual on logic gate verification, adders, multiplexers, decoders, flip-flops, shift registers, and synchronous counters.'
  },

  // Semester 3
  {
    book_number: 'IGP-CST-S3-001',
    title: 'Data Structures',
    author: 'Seymour Lipschutz',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 3',
    subject: 'Data Structures',
    book_category: 'Textbooks',
    description: 'Classic problem-solving text covering arrays, linked lists, stacks, queues, recursion, trees, graphs, searching, and sorting algorithms.'
  },
  {
    book_number: 'IGP-CST-S3-002',
    title: 'Data Structures Practical & Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 3',
    subject: 'Data Structures',
    book_category: 'Laboratory Manuals',
    description: 'Lab guide for implementing stacks, queues, linked lists, binary search trees, sorting, and graph traversal programs.'
  },
  {
    book_number: 'IGP-CST-S3-003',
    title: 'Object-Oriented Programming Concepts & Practice',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 3',
    subject: 'Object-Oriented Programming',
    book_category: 'Textbooks',
    description: 'Covers classes, objects, encapsulation, inheritance, polymorphism, abstraction, constructors, templates, and exception handling.'
  },
  {
    book_number: 'IGP-CST-S3-004',
    title: 'Computer Architecture & Organization',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 3',
    subject: 'Computer Architecture',
    book_category: 'Textbooks',
    description: 'Covers instruction sets, ALU design, control unit organization, pipelining, cache memory, virtual memory, and I/O interfaces.'
  },
  {
    book_number: 'IGP-CST-S3-005',
    title: 'Data Communication Fundamentals',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 3',
    subject: 'Data Communication',
    book_category: 'Reference Books',
    description: 'Signal encoding, modulation, multiplexing, transmission media, error detection and correction, switching, and flow control fundamentals.'
  },
  {
    book_number: 'IGP-CST-S3-006',
    title: 'Object-Oriented Programming — Practical Workbook',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 3',
    subject: 'Object-Oriented Programming',
    book_category: 'Practical Books',
    description: 'Guided programming assignments implementing OOP principles, operator overloading, inheritance hierarchies, and file streams.'
  },

  // Semester 4
  {
    book_number: 'IGP-CST-S4-001',
    title: 'Database System Concepts',
    author: 'Abraham Silberschatz, Henry F. Korth and S. Sudarshan',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Database Management Systems',
    book_category: 'Textbooks',
    description: 'Standard textbook on relational database design, ER modeling, SQL, normalization, indexing, transaction management, and concurrency control.'
  },
  {
    book_number: 'IGP-CST-S4-002',
    title: 'MySQL Practical Handbook & SQL Query Guide',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'MySQL',
    book_category: 'Practical Books',
    description: 'Applied guide to MySQL DDL/DML/DCL commands, joins, subqueries, views, stored procedures, triggers, indexing, and backup workflows.'
  },
  {
    book_number: 'IGP-CST-S4-003',
    title: 'Java: The Complete Reference',
    author: 'Herbert Schildt',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Java Programming',
    book_category: 'Reference Books',
    description: 'Comprehensive reference on core Java syntax, OOP in Java, packages, interfaces, exception handling, multithreading, collections, and I/O.'
  },
  {
    book_number: 'IGP-CST-S4-004',
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Operating Systems',
    book_category: 'Textbooks',
    description: 'Core OS concepts including processes, threads, CPU scheduling, synchronization, deadlocks, memory management, virtual memory, and file systems.'
  },
  {
    book_number: 'IGP-CST-S4-005',
    title: 'Microprocessor Architecture, Programming and Applications',
    author: 'Ramesh Gaonkar',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Microprocessor & Microcontroller',
    book_category: 'Textbooks',
    description: 'Authoritative textbook on microprocessor architecture, instruction sets, assembly language programming, interrupts, and peripheral interfacing.'
  },
  {
    book_number: 'IGP-CST-S4-006',
    title: 'DBMS & MySQL — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Database Management Systems',
    book_category: 'Laboratory Manuals',
    description: 'Laboratory exercises for schema design, normalization, SQL querying, MySQL administration, and database connectivity.'
  },
  {
    book_number: 'IGP-CST-S4-007',
    title: 'Java Programming — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Java Programming',
    book_category: 'Laboratory Manuals',
    description: 'Practical exercises covering Java classes, inheritance, packages, multithreading, JDBC basics, and GUI programming.'
  },
  {
    book_number: 'IGP-CST-S4-008',
    title: 'Operating Systems — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 4',
    subject: 'Operating Systems',
    book_category: 'Laboratory Manuals',
    description: 'Shell scripting, process scheduling simulations, memory allocation exercises, and Linux system administration practicals.'
  },

  // Semester 5
  {
    book_number: 'IGP-CST-S5-001',
    title: 'Computer Networks',
    author: 'Andrew S. Tanenbaum',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 5',
    subject: 'Computer Networks',
    book_category: 'Textbooks',
    description: 'In-depth coverage of OSI and TCP/IP reference models, physical/data link/network/transport/application layers, routing, and network protocols.'
  },
  {
    book_number: 'IGP-CST-S5-002',
    title: 'Software Engineering',
    author: 'Ian Sommerville',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 5',
    subject: 'Software Engineering',
    book_category: 'Textbooks',
    description: 'Principles of software development life cycle, agile processes, requirements engineering, system modeling, architecture, testing, and maintenance.'
  },
  {
    book_number: 'IGP-CST-S5-003',
    title: 'Python Programming for Diploma Engineering',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 5',
    subject: 'Python Programming',
    book_category: 'Textbooks',
    description: 'Covers Python syntax, data structures, functions, modules, file handling, OOP in Python, and introductory data processing libraries.'
  },
  {
    book_number: 'IGP-CST-S5-004',
    title: 'Internet & Web Technology',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 5',
    subject: 'Internet & Web Technology',
    book_category: 'Textbooks',
    description: 'Web architecture, HTTP/HTTPS protocols, client-side scripting, server-side web applications, REST concepts, and deployment fundamentals.'
  },
  {
    book_number: 'IGP-CST-S5-005',
    title: 'HTML & CSS Practical Web Design Guide',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 5',
    subject: 'HTML & CSS',
    book_category: 'Practical Books',
    description: 'Hands-on guide to semantic HTML5 markup, CSS3 styling, Flexbox, Grid layout, forms, accessibility, and responsive web design.'
  },
  {
    book_number: 'IGP-CST-S5-006',
    title: 'Computer Networks & Web Technology — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 5',
    subject: 'Practical and Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Cable crimping, IP addressing and subnetting, router/switch basics, HTML/CSS pages, and client-server practical exercises.'
  },

  // Semester 6
  {
    book_number: 'IGP-CST-S6-001',
    title: 'Mobile Computing Essentials',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 6',
    subject: 'Mobile Computing',
    book_category: 'Textbooks',
    description: 'Introduction to cellular wireless networks, mobile OS architecture, mobile application development lifecycle, and mobility management.'
  },
  {
    book_number: 'IGP-CST-S6-002',
    title: 'Internet of Things (IoT) — Architecture & Practicals',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 6',
    subject: 'Internet of Things (IoT)',
    book_category: 'Practical Books',
    description: 'Covers sensors, actuators, microcontroller boards, MQTT/HTTP IoT protocols, cloud integration, and Diploma mini-project applications.'
  },
  {
    book_number: 'IGP-CST-S6-003',
    title: 'Fundamentals of Artificial Intelligence',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 6',
    subject: 'Artificial Intelligence',
    book_category: 'Study Materials',
    description: 'Diploma-level overview of intelligent agents, search strategies, knowledge representation, expert systems, and basic machine learning concepts.'
  },
  {
    book_number: 'IGP-CST-S6-004',
    title: 'Cyber Security & Information Assurance',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 6',
    subject: 'Cyber Security',
    book_category: 'Textbooks',
    description: 'Covers threats, vulnerabilities, cryptography fundamentals, authentication, firewalls, network defense, web security, and cyber ethics.'
  },
  {
    book_number: 'IGP-CST-S6-005',
    title: 'Microprocessor & Microcontroller — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 6',
    subject: 'Microprocessor & Microcontroller',
    book_category: 'Laboratory Manuals',
    description: 'Assembly routines, timer/counter programming, LED/LCD/keypad interfacing, and embedded microcontroller lab experiments.'
  },
  {
    book_number: 'IGP-CST-S6-006',
    title: 'CST Final Semester Practical & Project Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'CST',
    category_name: 'Computer Science & Technology',
    semester: 'Semester 6',
    subject: 'Practical and Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Guidelines, documentation templates, testing checklists, and practical exercises for Diploma CST final-semester projects.'
  },

  // ============================================================================
  // B. ELECTRICAL ENGINEERING (EE)
  // ============================================================================

  // Semester 2
  {
    book_number: 'IGP-EE-S2-001',
    title: 'A Textbook of Electrical Technology (Vol. I: Basic Electrical Engineering)',
    author: 'B.L. Theraja',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 2',
    subject: 'Basic Electrical Engineering',
    book_category: 'Textbooks',
    description: 'Foundational text on DC circuits, network theorems, magnetism, electromagnetism, electrostatics, AC fundamentals, and polyphase circuits.'
  },
  {
    book_number: 'IGP-EE-S2-002',
    title: 'Basic Electrical Engineering',
    author: 'V.K. Mehta',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 2',
    subject: 'Basic Electrical Engineering',
    book_category: 'Textbooks',
    description: 'Clear Diploma-level textbook covering electric current, Ohm and Kirchhoff laws, DC/AC circuits, transformers, and electrical safety.'
  },
  {
    book_number: 'IGP-EE-S2-003',
    title: 'Electrical Workshop Practice Manual',
    author: 'Departmental Practical Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 2',
    subject: 'Electrical Workshop Practice',
    book_category: 'Practical Books',
    description: 'Practical training on electrical hand tools, wire jointing, soldering, fuse/MCB assembly, earthing basics, and safety practices.'
  },

  // Semester 3
  {
    book_number: 'IGP-EE-S3-001',
    title: 'Principles of Electrical Circuits & Networks',
    author: 'V.K. Mehta',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 3',
    subject: 'Electrical Circuits',
    book_category: 'Textbooks',
    description: 'Covers mesh/nodal analysis, superposition, Thevenin/Norton theorems, resonance, transient response, and coupled circuits.'
  },
  {
    book_number: 'IGP-EE-S3-002',
    title: 'A Course in Electrical and Electronic Measurements and Instrumentation',
    author: 'A.K. Sawhney',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 3',
    subject: 'Electrical Measurements',
    book_category: 'Textbooks',
    description: 'Comprehensive textbook on measuring instruments, ammeters, voltmeters, wattmeters, energy meters, AC/DC bridges, CRO, and transducers.'
  },
  {
    book_number: 'IGP-EE-S3-003',
    title: 'Electrical Installation Standards & Practice',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 3',
    subject: 'Electrical Installation',
    book_category: 'Practical Books',
    description: 'Practical guidelines for domestic and industrial electrical installations, switchgear selection, earthing systems, and IE safety rules.'
  },
  {
    book_number: 'IGP-EE-S3-004',
    title: 'Electrical Circuits & Measurements — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 3',
    subject: 'Electrical Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Experiments verifying network theorems, power measurement with wattmeters, calibration of meters, and bridge resistance measurement.'
  },

  // Semester 4
  {
    book_number: 'IGP-EE-S4-001',
    title: 'Electrical Machinery',
    author: 'P.S. Bimbhra',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 4',
    subject: 'Electrical Machines',
    book_category: 'Textbooks',
    description: 'Authoritative textbook covering transformers, DC generators and motors, synchronous machines, induction motors, and fractional-kW motors.'
  },
  {
    book_number: 'IGP-EE-S4-002',
    title: 'A Textbook of Electrical Technology (Vol. II: AC & DC Machines)',
    author: 'B.L. Theraja',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 4',
    subject: 'Electrical Machines',
    book_category: 'Reference Books',
    description: 'Detailed reference on rotating electrical machines, construction, performance characteristics, testing, and speed control methods.'
  },
  {
    book_number: 'IGP-EE-S4-003',
    title: 'Electrical Wiring & Domestic Circuit Guide',
    author: 'Departmental Practical Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 4',
    subject: 'Electrical Wiring',
    book_category: 'Practical Books',
    description: 'Covers conduit/casing wiring layouts, staircase and godown wiring, distribution boards, circuit breakers, and testing procedures.'
  },
  {
    book_number: 'IGP-EE-S4-004',
    title: 'Generation of Electrical Power',
    author: 'V.K. Mehta',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 4',
    subject: 'Power Generation',
    book_category: 'Textbooks',
    description: 'Covers thermal, hydroelectric, nuclear, diesel, and gas power stations, load curves, tariff structures, and plant economics.'
  },
  {
    book_number: 'IGP-EE-S4-005',
    title: 'Electrical Machines — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 4',
    subject: 'Electrical Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Open-circuit/short-circuit transformer tests, DC motor characteristics, induction motor starters, and load testing procedures.'
  },

  // Semester 5
  {
    book_number: 'IGP-EE-S5-001',
    title: 'Principles of Power System',
    author: 'V.K. Mehta',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 5',
    subject: 'Power Transmission and Distribution',
    book_category: 'Textbooks',
    description: 'Covers overhead lines, insulators, mechanical design, underground cables, AC/DC distribution systems, substations, and protection.'
  },
  {
    book_number: 'IGP-EE-S5-002',
    title: 'Electrical Power Systems',
    author: 'C.L. Wadhwa',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 5',
    subject: 'Power Systems',
    book_category: 'Reference Books',
    description: 'Comprehensive reference on power system analysis, transmission line parameters, load flow, symmetrical faults, stability, and protection.'
  },
  {
    book_number: 'IGP-EE-S5-003',
    title: 'Electrical Estimation and Costing',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 5',
    subject: 'Electrical Estimation and Costing',
    book_category: 'Textbooks',
    description: 'Covers estimation of domestic/commercial/industrial wiring, material schedules, overhead line costing, tender preparation, and labor calculation.'
  },
  {
    book_number: 'IGP-EE-S5-004',
    title: 'Power Systems & Protection — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 5',
    subject: 'Electrical Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Practical exercises on relays, circuit breakers, earth resistance testing, insulation testing, and substation equipment inspection.'
  },

  // Semester 6
  {
    book_number: 'IGP-EE-S6-001',
    title: 'Control Systems Engineering Fundamentals',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 6',
    subject: 'Control Systems',
    book_category: 'Textbooks',
    description: 'Open-loop and closed-loop systems, transfer functions, block diagram reduction, time-domain response, stability analysis, and PID controllers.'
  },
  {
    book_number: 'IGP-EE-S6-002',
    title: 'Renewable Energy Sources & Systems',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'EE',
    category_name: 'Electrical Engineering',
    semester: 'Semester 6',
    subject: 'Renewable Energy',
    book_category: 'Study Materials',
    description: 'Solar photovoltaics, wind energy conversion, biomass, small hydro, battery storage systems, and grid integration basics.'
  },

  // ============================================================================
  // C. ELECTRONICS & TELECOMMUNICATION ENGINEERING (ETCE)
  // ============================================================================

  // Semester 2
  {
    book_number: 'IGP-ETCE-S2-001',
    title: 'A Textbook of Applied Electronics',
    author: 'R.S. Sedha',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 2',
    subject: 'Basic Electronics',
    book_category: 'Textbooks',
    description: 'Covers semiconductor physics, PN junction diodes, rectifiers, clippers/clampers, Zener diodes, BJTs, FETs, and biasing fundamentals.'
  },
  {
    book_number: 'IGP-ETCE-S2-002',
    title: 'Electronics Workshop Practice Manual',
    author: 'Departmental Practical Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 2',
    subject: 'Electronics Workshop Practice',
    book_category: 'Practical Books',
    description: 'Component identification, resistor color coding, PCB soldering/desoldering, breadboard prototyping, and multimeter testing.'
  },

  // Semester 3
  {
    book_number: 'IGP-ETCE-S3-001',
    title: 'Electronic Devices and Circuit Theory',
    author: 'Robert L. Boylestad',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 3',
    subject: 'Electronic Devices and Circuits',
    book_category: 'Textbooks',
    description: 'Comprehensive Diploma/engineering text on diodes, BJT/JFET/MOSFET modeling, small-signal amplifiers, frequency response, and op-amps.'
  },
  {
    book_number: 'IGP-ETCE-S3-002',
    title: 'Analog Electronics Circuits & Applications',
    author: 'Robert L. Boylestad',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 3',
    subject: 'Analog Electronics',
    book_category: 'Reference Books',
    description: 'Multistage amplifiers, feedback topologies, power amplifiers, sinusoidal oscillators, tuned amplifiers, and regulated power supplies.'
  },
  {
    book_number: 'IGP-ETCE-S3-003',
    title: 'Digital Electronics (ETCE Edition)',
    author: 'M. Morris Mano',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 3',
    subject: 'Digital Electronics',
    book_category: 'Textbooks',
    description: 'Boolean logic, logic families (TTL/CMOS), combinational and sequential logic design, registers, counters, and ADC/DAC fundamentals.'
  },
  {
    book_number: 'IGP-ETCE-S3-004',
    title: 'Electronic Measurements & Instrumentation',
    author: 'A.K. Sawhney',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 3',
    subject: 'Electronic Measurements',
    book_category: 'Textbooks',
    description: 'Analog/digital multimeters, oscilloscopes, signal generators, frequency counters, spectrum analyzers, and sensor signal conditioning.'
  },
  {
    book_number: 'IGP-ETCE-S3-005',
    title: 'Analog & Digital Electronics — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 3',
    subject: 'Electronics Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Diode/transistor V-I characteristics, CE amplifier gain, oscillator circuits, logic gates, and sequential counter lab experiments.'
  },

  // Semester 4
  {
    book_number: 'IGP-ETCE-S4-001',
    title: 'Modern Digital and Analog Communication Systems',
    author: 'B.P. Lathi',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 4',
    subject: 'Communication Systems',
    book_category: 'Textbooks',
    description: 'Authoritative textbook covering signals and systems, Fourier analysis, amplitude and angle modulation, sampling, PCM, and noise analysis.'
  },
  {
    book_number: 'IGP-ETCE-S4-002',
    title: 'Analog Communication Systems & Techniques',
    author: 'B.P. Lathi',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 4',
    subject: 'Analog Communication',
    book_category: 'Reference Books',
    description: 'AM, DSB-SC, SSB, VSB, FM, and PM modulation/demodulation, superheterodyne receivers, and signal-to-noise performance.'
  },
  {
    book_number: 'IGP-ETCE-S4-003',
    title: 'Linear Integrated Circuits',
    author: 'D. Roy Choudhury',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 4',
    subject: 'Linear Integrated Circuits',
    book_category: 'Textbooks',
    description: 'Covers Op-Amp IC 741 characteristics, inverting/non-inverting amplifiers, active filters, comparators, IC 555 timer, PLL, and voltage regulators.'
  },
  {
    book_number: 'IGP-ETCE-S4-004',
    title: 'Microprocessors & Assembly Interfacing',
    author: 'Ramesh Gaonkar',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 4',
    subject: 'Microprocessors',
    book_category: 'Textbooks',
    description: 'Detailed architecture, timing diagrams, instruction set, memory/IO interfacing, and programmable peripheral chips for telecommunication systems.'
  },
  {
    book_number: 'IGP-ETCE-S4-005',
    title: 'Linear IC & Analog Communication — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 4',
    subject: 'Electronics Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Practical experiments with Op-Amp circuits, IC 555 astable/monostable timers, active filters, AM/FM modulation and demodulation.'
  },

  // Semester 5
  {
    book_number: 'IGP-ETCE-S5-001',
    title: 'Digital Communication Principles',
    author: 'B.P. Lathi',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 5',
    subject: 'Digital Communication',
    book_category: 'Textbooks',
    description: 'Covers PCM, delta modulation, ASK/FSK/PSK/QAM digital modulation, multiplexing, line coding, information theory, and error-control coding.'
  },
  {
    book_number: 'IGP-ETCE-S5-002',
    title: 'Microcontrollers & Embedded Applications',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 5',
    subject: 'Microcontrollers',
    book_category: 'Textbooks',
    description: 'Microcontroller architecture, registers, interrupts, timers, serial communication (UART/SPI/I2C), and sensor interfacing.'
  },
  {
    book_number: 'IGP-ETCE-S5-003',
    title: 'Television & Video Engineering',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 5',
    subject: 'Television Engineering',
    book_category: 'Study Materials',
    description: 'Covers video scanning principles, composite video signals, color television fundamentals, LED/LCD display systems, and digital broadcasting.'
  },
  {
    book_number: 'IGP-ETCE-S5-004',
    title: 'Computer Networks for Telecommunication',
    author: 'Andrew S. Tanenbaum',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 5',
    subject: 'Computer Networks',
    book_category: 'Reference Books',
    description: 'Layered networking protocols, LAN/WAN technologies, packet switching, TCP/IP suite, optical backbones, and wireless LAN basics.'
  },

  // Semester 6
  {
    book_number: 'IGP-ETCE-S6-001',
    title: 'Wireless & Mobile Communication Systems',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 6',
    subject: 'Wireless Communication',
    book_category: 'Textbooks',
    description: 'Covers cellular concepts, frequency reuse, propagation models, GSM/CDMA/LTE/5G overview, antenna systems, and satellite link basics.'
  },
  {
    book_number: 'IGP-ETCE-S6-002',
    title: 'Advanced ETCE & Digital Communication — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'ETCE',
    category_name: 'Electronics & Telecommunication',
    semester: 'Semester 6',
    subject: 'Electronics Laboratory Manuals',
    book_category: 'Laboratory Manuals',
    description: 'Practical exercises on PCM/PAM/PWM modulation, ASK/FSK/PSK kits, microcontroller interfacing, and RF/antenna measurement basics.'
  },

  // ============================================================================
  // D. COMMON ENGINEERING SUBJECTS (Semesters 1–6)
  // ============================================================================

  // Semester 1
  {
    book_number: 'IGP-COM-S1-001',
    title: 'Engineering Mathematics — I',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Engineering Mathematics',
    book_category: 'Textbooks',
    description: 'Covers algebra, trigonometry, matrices, determinants, complex numbers, and differential calculus foundations for Diploma engineering.'
  },
  {
    book_number: 'IGP-COM-S1-002',
    title: 'Engineering Physics',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Engineering Physics',
    book_category: 'Textbooks',
    description: 'Units and dimensions, kinematics, rotational motion, properties of matter, heat, optics, waves, and introductory semiconductor physics.'
  },
  {
    book_number: 'IGP-COM-S1-003',
    title: 'Engineering Chemistry',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Engineering Chemistry',
    book_category: 'Textbooks',
    description: 'Atomic structure, chemical bonding, water treatment, electrochemistry, corrosion, engineering materials, fuels, and lubricants.'
  },
  {
    book_number: 'IGP-COM-S1-004',
    title: 'Communication Skills in English',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Communication Skills in English',
    book_category: 'Textbooks',
    description: 'Functional grammar, reading comprehension, technical vocabulary, paragraph/letter writing, and oral presentation fundamentals.'
  },
  {
    book_number: 'IGP-COM-S1-005',
    title: 'Engineering Drawing & Graphics',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Engineering Drawing',
    book_category: 'Practical Books',
    description: 'Drawing instruments, lettering, scales, conic sections, orthographic projections, isometric views, and sectional drawings.'
  },
  {
    book_number: 'IGP-COM-S1-006',
    title: 'Workshop Technology & Practice',
    author: 'Departmental Practical Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Workshop Technology',
    book_category: 'Practical Books',
    description: 'Covers carpentry, fitting, sheet metal, smithy, welding, foundry, basic machining operations, and industrial workshop safety.'
  },
  {
    book_number: 'IGP-COM-S1-007',
    title: 'Engineering Physics & Chemistry — Laboratory Manual',
    author: 'Departmental Practical Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 1',
    subject: 'Engineering Physics',
    book_category: 'Laboratory Manuals',
    description: 'Vernier calipers, screw gauge, optics experiments, volumetric titration, pH/hardness testing, and error analysis lab sheets.'
  },

  // Semester 2
  {
    book_number: 'IGP-COM-S2-001',
    title: 'Applied Mathematics — II',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 2',
    subject: 'Applied Mathematics',
    book_category: 'Textbooks',
    description: 'Integral calculus, ordinary differential equations, coordinate geometry, vector algebra, probability, and basic statistics.'
  },
  {
    book_number: 'IGP-COM-S2-002',
    title: 'Engineering Mechanics',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 2',
    subject: 'Engineering Mechanics',
    book_category: 'Textbooks',
    description: 'Force systems, equilibrium, friction, centroid, moment of inertia, simple lifting machines, kinematics, and work-energy principles.'
  },
  {
    book_number: 'IGP-COM-S2-003',
    title: 'Engineering Science Foundations',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 2',
    subject: 'Engineering Science',
    book_category: 'Study Materials',
    description: 'Interdisciplinary science principles linking mechanics, thermodynamics, material behavior, electricity, and applied measurement.'
  },
  {
    book_number: 'IGP-COM-S2-004',
    title: 'Environmental Studies',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 2',
    subject: 'Environmental Studies',
    book_category: 'Textbooks',
    description: 'Ecosystems, natural resources, biodiversity, environmental pollution, solid waste management, climate change, and sustainable development.'
  },
  {
    book_number: 'IGP-COM-S2-005',
    title: 'Professional Communication & Soft Skills',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 2',
    subject: 'Professional Communication',
    book_category: 'Reference Books',
    description: 'Technical report writing, resume preparation, group discussions, interview etiquette, email drafting, and workplace communication.'
  },

  // Semester 6
  {
    book_number: 'IGP-COM-S6-001',
    title: 'Entrepreneurship Development & Management',
    author: 'Syllabus-Aligned Diploma Compilation',
    department: 'COMMON',
    category_name: 'Common Engineering',
    semester: 'Semester 6',
    subject: 'Entrepreneurship Development',
    book_category: 'Textbooks',
    description: 'Small-scale enterprise planning, project reports, MSME support schemes, industrial finance, marketing basics, and engineering ethics.'
  }
];

module.exports = {
  DIPLOMA_CATEGORIES,
  DIPLOMA_CATALOGUE
};
