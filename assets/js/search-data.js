// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "about",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-blog",
          title: "blog",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/blog/";
          },
        },{id: "nav-projects",
          title: "projects",
          description: "Projects I have worked on.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/projects/";
          },
        },{id: "post-drawing-with-discrete-fourier-transform-dft",
        
          title: "Drawing with Discrete Fourier Transform (DFT)",
        
        description: "Extract an image contour, derive the discrete Fourier transform, and compare reconstructions using 5 to all coefficients.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/fourier_drawing/";
          
        },
      },{id: "post-quaternion-compression-for-skeletal-animation",
        
          title: "Quaternion Compression for Skeletal Animation",
        
        description: "Compare Direct XYZW and Smallest Three, then see how adaptive bit allocation affects the motion of an animated Wyvern.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/quaternion_quantization/";
          
        },
      },{id: "post-how-to-build-and-balance-slot-machine-mechanics-rtp-amp-variance",
        
          title: "How to Build and Balance Slot Machine Mechanics (RTP &amp; Variance)",
        
        description: "Learn how to build and balance slot machine-like game mechanics using probability, RTP, variance, and interactive simulations.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/building-and-balancing-slot-like-game-mechanics/";
          
        },
      },{id: "post-reflections-on-vapor-building-a-3d-smoke-simulator",
        
          title: "Reflections on Vapor (Building a 3D Smoke Simulator)",
        
        description: "What I learned building a real-time 3D fluid simulation with GPU acceleration from scratch.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/vapor/";
          
        },
      },{id: "post-reflections-on-turing-complete-building-a-cpu-from-scratch",
        
          title: "Reflections on Turing Complete (Building a CPU from Scratch)",
        
        description: "How building a virtual CPU changed my perspective on computer architecture, control flow, and hardware design.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/turing-complete/";
          
        },
      },{id: "post-file-compression-using-huffman-coding",
        
          title: "File Compression Using Huffman Coding",
        
        description: "Huffman encoder/decoder from scratch",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/huffman-coding/";
          
        },
      },{id: "projects-mia",
              title: 'mia',
              description: "Exploring GPU compiler behavior and microarchitecture through CUDA and Vulkan, from PTX/SPIR-V to SASS and performance analysis.",
              section: "Projects",handler: () => {
                  window.location.href = "/projects/mia/";
                },},{id: "projects-vapor",
              title: 'Vapor',
              description: "Interactive real-time 3D smoke plume simulation with GPU-accelerated fluid solver and volume ray-marching",
              section: "Projects",handler: () => {
                  window.location.href = "/projects/vapor/";
                },},{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
