/* Robot builder catalog. Data only, no logic.

   Rules for this file
   - Every number comes from the research logs (docs/reports/2026-12-14-spinoff-website/logs,
     ref-gap-3-builder-data and research-vn-components) and carries its source URL in `src`.
   - null means the maker publishes no figure (UNVERIFIED in the log). The builder then lists
     the part as "not counted" instead of guessing.
   - Third-party products are named only as parts or as the reference behind a guide figure,
     never as our products.
   - All visible text is an {en, vi} pair. No colons in visible prose (house rule). */

import { PHOTOS } from './builder-photos.mjs';
import { PARTS } from './builder-parts.mjs';

/* Source URLs, named once and reused below. */
export const S = {
  x500: 'https://docs.holybro.com/drone-development-kit/px4-development-kit-x500v2',
  x650: 'https://docs.holybro.com/drone-development-kit/x650-development-kit/overview',
  x650Motor: 'https://docs.holybro.com/drone-development-kit/x650-development-kit/motor-specifications',
  jetsonBoard: 'https://docs.holybro.com/autopilot/pixhawk-baseboards/pixhawk-jetson-baseboard/overview-and-specification',
  jetsonBoardMass: 'https://docs.holybro.com/autopilot/pixhawk-baseboards/pixhawk-jetson-baseboard/dimension-and-weight',
  orinNx: 'https://developer.nvidia.com/downloads/jetson-orin-nx-module-series-data-sheet',
  jetsonBoardPx4: 'https://docs.px4.io/main/en/companion_computer/holybro_pixhawk_jetson_baseboard.html',
  jetpack62: 'https://developer.nvidia.com/blog/nvidia-jetpack-6-2-brings-super-mode-to-nvidia-jetson-orin-nano-and-jetson-orin-nx-modules/',
  tb4Features: 'https://turtlebot.github.io/turtlebot4-user-manual/overview/features.html',
  rplidarA1: 'https://www.slamtec.com/en/lidar/a1',
  tb4Power: 'https://turtlebot.github.io/turtlebot4-user-manual/electrical/power_budget.html',
  jackal: 'https://clearpathrobotics.com/jackal-small-unmanned-ground-vehicle/',
  bluerov2: 'https://bluerobotics.com/store/rov/bluerov2/',
  tubes: 'https://bluerobotics.com/store/watertight-enclosures/locking-series/wte-locking-tube-r1-vp/',
  d435i: 'https://www.realsenseai.com/products/depth-camera-d435i/',
  d455: 'https://store.realsenseai.com/buy-realsense-depth-camera-d455.html',
  d400: 'https://www.realsenseai.com/wp-content/uploads/2026/03/RealSense-D400-Series-Datasheet-Mar-2026.pdf',
  oakD: 'https://docs.luxonis.com/hardware/products/OAK-D',
  oakDSheet: 'https://github.com/luxonis/oak-hardware/blob/master/BW1098OAK_USB3C/Datasheet/OAK-D_Datasheet.pdf',
  oakDPro: 'https://docs.luxonis.com/hardware/products/oak-d-pro',
  mid360: 'https://www.livoxtech.com/mid-360/specs',
  m10: 'https://docs.holybro.com/gps-and-rtk-system/m8n-m9n-m10-gps/standard-m10-m9n-m8n-gps/overview',
  sik: 'https://docs.holybro.com/radio/sik-telemetry-radio-v3',
  sikPower: 'https://ardupilot.org/copter/docs/common-3dr-radio-advanced-configuration-and-technical-information.html',
  t200: 'https://bluerobotics.com/store/thrusters/t100-t200-thrusters/t200-thruster-r2-rp/',
  lumen: 'https://bluerobotics.com/store/thrusters/lights/lumen-sets-r2-rp/',
  ping360: 'https://bluerobotics.com/store/sonars/imaging-sonars/ping360-sonar-r1-rp/',
  ping2: 'https://bluerobotics.com/store/sonars/echosounders/ping-sonar-r2-rp/',
  dvl: 'https://www.waterlinked.com/shop/dvl-a50-1248',
  dvlPower: 'https://docs.waterlinked.com/dvl/electrical/',
  navigator: 'https://bluerobotics.com/store/comm-control-power/control/navigator/',
  lowLightCam: 'https://bluerobotics.com/store/sensors-cameras/cameras/cam-usb-low-light-r1/',
  newton: 'https://bluerobotics.com/store/thrusters/grippers/newton-gripper-asm-r2-rp/',
  fathom: 'https://bluerobotics.com/store/cables-connectors/cables/fathom-rov-tether-by-the-meter/',
  fxti: 'https://bluerobotics.com/store/rov/bluerov2-accessories/fxti-asm-r1-rp/',
  rovBattery: 'https://bluerobotics.com/store/comm-control-power/powersupplies-batteries/battery-li-4s-18ah-r3/',
  radioExempt2021: 'https://hethongphapluat.com/circular-no-08-2021-tt-btttt-dated-october-14-2021-on-prescribing-list-of-license-exempt-radio-devices-and-accompanying-technical-and-operational-conditions.html',
  radioExempt2025: 'https://hethongphapluat.com/thong-tu-01-2025-tt-bkhcn-573e457e1a9cf4e7914df3fb97840619.html',
  droneLaw: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/10/129-vbhn-vpqh.signed.pdf',
  decree288: 'https://hcc.nghean.gov.vn/laws/detail/Nghi-dinh-so-288-2025-ND-CP-cua-Chinh-phu-Quy-dinh-ve-quan-ly-tau-bay-khong-nguoi-lai-va-phuong-tien-bay-khac-1991/?download=1&id=0',
  decree288En: 'https://english.luatvietnam.vn/decree-no-288-2025-nd-cp-dated-november-5-2025-of-the-government-providing-the-management-of-unmanned-aircraft-and-other-aerial-vehicles-418028-doc1.html',
  pesticides: 'https://daibieunhandan.vn/danh-muc-thuoc-bao-ve-thuc-vat-co-them-nhieu-thuoc-sinh-hoc-10422507.html',
  rockblock: 'https://www.groundcontrol.com/product/rockblock-9603-compact-plug-and-play-satellite-transmitter',
  certus: 'https://www.iridium.com/products/iridium-certus-9770/',
  agrasT100: 'https://ag.dji.com/t100/specs',
  xagP150: 'https://www.xa.com/en/p150/p150specs',
  xagR200: 'https://www.xa.com/en/r200',
  sprayCare: 'https://ag.dji.com/newsroom/agras-t40-preseason-maintenance-guide',
  corrosion: 'https://bluerobotics.com/learn/fighting-galvanic-corrosion-with-zinc-and-tef-gel/',
  rovRinse: 'https://bluerobotics.com/learn/bluerov2-operation/',
  tetherGuide: 'https://www.deeptrekker.com/resources/rov-buying-guide',
  underwaterLinks: 'https://www.mdpi.com/2077-1312/13/8/1505',
  underwaterGps: 'https://waterlinked.com/underwater-gps',
  canopyGnss: 'https://www.mdpi.com/1424-8220/24/19/6404',
  vioDrone: 'https://www.modalai.com/products/starling-2-max',
  decree288Gazette: 'https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/11/46557/59692-1-20251589-1590288-2025-nd-cp.pdf',
  roadLaw: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf',
  radioExemptText: 'https://caselaw.vn/van-ban-phap-luat/401574-thong-tu-so-08-2021-tt-btttt-ngay-14-10-2021-cua-bo-truong-bo-thong-tin-va-truyen-thong-quy-dinh-ve-danh-muc-thiet-bi-vo-tuyen-dien-duoc-mien-giay-phep-su-dung-tan-so-vo-tuyen-dien-dieu-kien-ky-thuat-va-khai-thac-kem-theo',
  rtkF9p: 'https://docs.holybro.com/gps-and-rtk-system/f9p-h-rtk-series/dronecan-f9p/specification',
  usD1: 'https://ainstein.ai/us-d1-all-weather-radar-altimeter/',
  os1: 'https://data.ouster.io/downloads/datasheets/datasheet-rev8-v4p0-os1.pdf',
  os1Page: 'https://ouster.com/products/hardware/os1',
  arkFlow: 'https://arkelectron.com/product/ark-flow/',
  tf02pro: 'https://en.benewake.com/uploadfiles/2024/04/20240426135509321.pdf',
  tf02proPage: 'https://en.benewake.com/TF02Pro/index.html',
  zed2i: 'https://www.stereolabs.com/store/products/zed-2i',
  zed2iSheet: 'https://cdn.sanity.io/files/s18ewfw4/staging/b3b10bc2ff6699917f6eb6253e771b9c33cef890.pdf/ZED%202i%20-%20Datasheet.pdf'
};

export const BRAND = 'T-Lyn Robotics';
export const CONTACT = { email: 'hello@example.com', zalo: 'https://zalo.me/0383737713' };

export const DOMAINS = ['aerial', 'ground', 'underwater'];

/* tag = domain tag class in site.css. The robot images are the T-Lyn sprite, by domain key.
   name matches the domain tags on the other pages, phrase is used inside sentences. */
export const DOMAIN_INFO = {
  aerial: { name: { en: 'Aerial', vi: 'Trên không' }, phrase: { en: 'an aerial robot', vi: 'robot bay' },
    tag: 'air' },
  ground: { name: { en: 'Ground', vi: 'Mặt đất' }, phrase: { en: 'a ground robot', vi: 'robot mặt đất' },
    tag: 'ground' },
  underwater: {
    name: { en: 'Underwater', vi: 'Dưới nước' }, phrase: { en: 'an underwater robot', vi: 'robot dưới nước' },
    tag: 'water',
    status: { en: 'In development', vi: 'Đang phát triển' }
  }
};

/* Steps in order. key = short URL hash key (see builder-core.mjs). domains limits a step to some
   robot types, and the numbers shown are counted per robot type (stepsFor in builder-core.mjs). */
export const STEPS = [
  { key: 'p', multi: false, name: { en: 'Platform', vi: 'Nền tảng' },
    hint: { en: 'Choose one. Guide figures come from reference machines and are confirmed for each build.',
            vi: 'Chọn một. Số liệu tham khảo lấy từ máy tham chiếu và được xác nhận cho từng cấu hình.' } },
  { key: 'f', multi: true, name: { en: 'Drone parts', vi: 'Bộ phận drone' },
    hint: { en: 'The platform comes with its kit parts. Choose others here to change them, and an engineer checks that they match. These parts are the drone itself, so they stay out of the module totals.',
            vi: 'Nền tảng đi kèm các bộ phận của bộ kit. Chọn bộ phận khác ở đây để thay đổi, kỹ sư sẽ kiểm tra độ tương thích. Đây là phần thân drone nên không tính vào tổng của các mô-đun.' },
    /* the same step for the other robot types, under their own name (stepsFor in builder-core.mjs) */
    byDomain: {
      ground: { name: { en: 'Robot parts', vi: 'Bộ phận robot' },
        hint: { en: 'Choose the parts of the robot body, such as the chassis, motors and wheels, and an engineer checks that they match. These parts are the robot itself, so they stay out of the module totals.',
                vi: 'Chọn các bộ phận của thân robot như khung gầm, động cơ và bánh xe, kỹ sư sẽ kiểm tra độ tương thích. Đây là phần thân robot nên không tính vào tổng của các mô-đun.' } },
      underwater: { name: { en: 'Robot parts', vi: 'Bộ phận robot' },
        hint: { en: 'Choose the parts of the vehicle body, such as the frame, thrusters and sensors, and an engineer checks that they match. These parts are the vehicle itself, so they stay out of the module totals. Parts in the water still count for the depth rating.',
                vi: 'Chọn các bộ phận của thân robot như khung, chân vịt và cảm biến, kỹ sư sẽ kiểm tra độ tương thích. Đây là phần thân robot nên không tính vào tổng của các mô-đun. Các bộ phận nằm trong nước vẫn được tính vào định mức độ sâu.' } }
    } },
  { key: 'c', multi: false, name: { en: 'Onboard computer', vi: 'Máy tính trên robot' },
    hint: { en: 'Runs mapping, localization and your mission software on the robot.',
            vi: 'Chạy lập bản đồ, định vị và phần mềm nhiệm vụ ngay trên robot.' } },
  { key: 'a', multi: true, optional: true, name: { en: 'AI accelerator', vi: 'Bộ tăng tốc AI' },
    hint: { en: 'Choose any. An add-on chip that runs camera AI, such as object detection, beside the onboard computer. A Jetson already has a GPU for this.',
            vi: 'Chọn tùy ý. Chip gắn thêm để chạy AI trên camera, ví dụ nhận diện vật thể, bên cạnh máy tính trên robot. Máy tính Jetson đã có sẵn GPU cho việc này.' } },
  { key: 's', multi: true, name: { en: 'Navigation sensors', vi: 'Cảm biến định vị' },
    hint: { en: 'Choose any. The robot localizes against what these sensors map.',
            vi: 'Chọn tùy ý. Robot tự định vị dựa trên bản đồ do các cảm biến này tạo ra.' } },
  { key: 'm', multi: true, optional: true, name: { en: 'Mission payload', vi: 'Thiết bị nhiệm vụ' },
    hint: { en: 'Choose any. What the robot must see, carry or do at the site.',
            vi: 'Chọn tùy ý. Những gì robot cần quan sát, mang theo hoặc thực hiện tại hiện trường.' } },
  { key: 'r', multi: true, name: { en: 'Communication', vi: 'Liên lạc' },
    hint: { en: 'Choose any. The robot keeps working when a link drops.',
            vi: 'Chọn tùy ý. Robot vẫn tiếp tục làm việc khi mất kết nối.' } },
  { key: 'k', multi: true, name: { en: 'Power and field kit', vi: 'Nguồn điện và đồ dùng hiện trường' },
    hint: { en: 'Choose any. Field kit stays on the ground. Only parts carried on the robot count in the totals.',
            vi: 'Chọn tùy ý. Đồ dùng hiện trường ở lại mặt đất. Chỉ những bộ phận lắp trên robot mới được tính vào tổng.' } },
  { key: 'w', multi: true, name: { en: 'Software and support', vi: 'Phần mềm và hỗ trợ' },
    hint: { en: 'Choose any. Open software, so your team keeps control.',
            vi: 'Chọn tùy ý. Phần mềm mở, đội của bạn luôn chủ động.' } }
];

/* Groups inside a step, in display order. Every item of these steps names one in kind. */
export const KINDS = {
  /* One list for every robot type; a group with no part for a type is left out, and byDomain
     gives a group the name it has on that type (kindsFor in builder-core.mjs). */
  f: [
    { key: 'frame', name: { en: 'Frame', vi: 'Khung' },
      byDomain: { ground: { name: { en: 'Chassis', vi: 'Khung gầm' } } } },
    { key: 'motor', name: { en: 'Motors', vi: 'Động cơ' },
      byDomain: { ground: { name: { en: 'Drive motors', vi: 'Động cơ dẫn động' } } } },
    { key: 'thruster', name: { en: 'Thrusters', vi: 'Động cơ đẩy' } },
    { key: 'esc', name: { en: 'Speed controllers (ESC)', vi: 'Bộ điều tốc (ESC)' } },
    { key: 'driver', name: { en: 'Motor drivers', vi: 'Mạch điều khiển động cơ' } },
    { key: 'prop', name: { en: 'Propellers', vi: 'Cánh quạt' } },
    { key: 'wheel', name: { en: 'Wheels and tracks', vi: 'Bánh xe và bánh xích' } },
    { key: 'fc', name: { en: 'Flight controller', vi: 'Bộ điều khiển bay' },
      byDomain: { ground: { name: { en: 'Drive controller', vi: 'Bộ điều khiển chuyển động' } } } },
    { key: 'sensor', name: { en: 'Depth, temperature and leak sensors', vi: 'Cảm biến độ sâu, nhiệt độ và rò nước' } },
    { key: 'rx', name: { en: 'Remote control receiver', vi: 'Bộ thu điều khiển từ xa' } },
    { key: 'tx', name: { en: 'Remote control transmitter', vi: 'Tay điều khiển từ xa' } },
    { key: 'gamepad', name: { en: 'Topside controller', vi: 'Tay điều khiển trên bờ' } },
    { key: 'power', optional: true, name: { en: 'Power regulator', vi: 'Bộ ổn áp' },
      byDomain: { underwater: { name: { en: 'Power parts', vi: 'Linh kiện nguồn' } } } },
    { key: 'buoy', name: { en: 'Buoyancy and ballast', vi: 'Phao nổi và vật dằn' } },
    { key: 'seal', name: { en: 'Penetrators and connectors', vi: 'Đầu xuyên vỏ và đầu nối' } },
    { key: 'safety', optional: true, name: { en: 'Parachute', vi: 'Dù an toàn' } },
    { key: 'estop', name: { en: 'Emergency stop', vi: 'Dừng khẩn cấp' } }
  ],
  s: [
    { key: 'cam', name: { en: 'Depth cameras', vi: 'Camera chiều sâu' } },
    { key: 'lidar', name: { en: 'LiDAR', vi: 'LiDAR' } },
    { key: 'near', optional: true, name: { en: 'Height above ground', vi: 'Độ cao so với mặt đất' } },
    { key: 'pos', optional: true, name: { en: 'Satellite position', vi: 'Định vị vệ tinh' } },
    { key: 'sound', name: { en: 'Sonar and acoustics', vi: 'Sonar và âm học' } }
  ],
  m: [
    { key: 'cams', name: { en: 'Cameras', vi: 'Camera' } },
    { key: 'gimbal', name: { en: 'Gimbals and gimbal cameras', vi: 'Gimbal và camera gimbal' } },
    { key: 'optics', name: { en: 'Lenses, filters and camera boards', vi: 'Ống kính, kính lọc và bo mạch camera' } },
    { key: 'light', name: { en: 'Lights', vi: 'Đèn' } },
    { key: 'data', name: { en: 'Recording and storage', vi: 'Ghi và lưu trữ dữ liệu' } },
    { key: 'work', name: { en: 'Tools for the job', vi: 'Thiết bị làm việc' } }
  ],
  r: [
    { key: 'telem', name: { en: 'Telemetry radios', vi: 'Radio telemetry' } },
    { key: 'link', name: { en: 'Video and data links', vi: 'Đường truyền video và dữ liệu' } },
    { key: 'mobile', optional: true, name: { en: 'Mobile network', vi: 'Mạng di động' } },
    { key: 'sat', optional: true, name: { en: 'Satellite', vi: 'Vệ tinh' } },
    { key: 'topside', name: { en: 'Topside interface', vi: 'Giao tiếp trên bờ' } }
  ],
  k: [
    { key: 'pack', name: { en: 'Batteries', vi: 'Pin' } },
    { key: 'base', name: { en: 'Charging and ground station', vi: 'Sạc và trạm mặt đất' } },
    { key: 'tool', optional: true, name: { en: 'Cables and tools', vi: 'Dây cáp và dụng cụ' } }
  ]
};

/* Platforms. guide = payload guide from a reference machine (maker figure), or null when the
   figure is confirmed per build. powerLimit = total supply of the reference base.
   pack = cell count of the flight pack. spray = which R1 message applies (default block). */
export const PLATFORMS = [
  { id: 'quad-lab', domain: 'aerial',
    name: { en: 'Compact quadrotor, lab-built', vi: 'Quadrotor nhỏ gọn, do phòng thí nghiệm chế tạo' },
    desc: { en: 'The PAIRS Lab design with a 3D-printed frame, an NVIDIA Jetson computer and a RealSense depth camera. Payload is confirmed per build.',
            vi: 'Thiết kế của PAIRS Lab với khung in 3D, máy tính NVIDIA Jetson và camera chiều sâu RealSense. Tải trọng được xác nhận theo từng cấu hình.' },
    guide: null },
  { id: 'quad-500', domain: 'aerial', pack: '4S', kit: ['fr-x500'],
    name: { en: 'Standard quadrotor, 500 mm class', vi: 'Quadrotor tiêu chuẩn, cỡ 500 mm' },
    desc: { en: 'Outdoor mapping and inspection with a depth camera or a compact LiDAR.',
            vi: 'Lập bản đồ và kiểm tra ngoài trời với camera chiều sâu hoặc LiDAR gọn nhẹ.' },
    guide: { g: 1000, ref: 'Holybro X500 V2',
             note: { en: 'maker figure at 70% throttle on a 4S 5000 mAh pack', vi: 'số liệu nhà sản xuất ở 70% ga với pin 4S 5000 mAh' },
             src: S.x500 } },
  { id: 'quad-650', domain: 'aerial', pack: '6S', spray: 'heavy',
    name: { en: 'Heavy quadrotor, 650 mm class', vi: 'Quadrotor tải nặng, cỡ 650 mm' },
    desc: { en: 'Heavier payloads, such as a LiDAR together with zoom or thermal cameras.',
            vi: 'Mang tải nặng hơn, ví dụ LiDAR cùng camera zoom hoặc camera nhiệt.' },
    guide: { g: 3100, ref: 'Holybro X650',
             note: { en: 'maker figure with its 6S 10000 mAh pack', vi: 'số liệu nhà sản xuất với pin 6S 10000 mAh' },
             src: S.x650 } },
  { id: 'own-air', domain: 'aerial', spray: 'own',
    name: { en: 'Your own airframe, autonomy kit only', vi: 'Khung drone của bạn, chỉ lắp bộ tự hành' },
    desc: { en: 'We fit the computer, sensors and software to a drone you already fly. Payload is checked against your airframe.',
            vi: 'Chúng tôi lắp máy tính, cảm biến và phần mềm lên drone bạn đang dùng. Tải trọng được kiểm tra theo khung của bạn.' },
    guide: null },
  { id: 'base-indoor', domain: 'ground',
    name: { en: 'Compact indoor base', vi: 'Đế robot nhỏ gọn trong nhà' },
    desc: { en: 'Wheeled base for labs, warehouses and teaching, indoors.',
            vi: 'Đế bánh xe cho phòng thí nghiệm, nhà kho và giảng dạy, dùng trong nhà.' },
    guide: { g: 9000, ref: 'TurtleBot 4',
             note: { en: 'maker maximum', vi: 'mức tối đa của nhà sản xuất' },
             src: S.tb4Features },
    powerLimit: { w: 28.8, ref: 'TurtleBot 4',
                  note: { en: 'total from the reference power adapter', vi: 'tổng công suất từ bộ nguồn của máy tham chiếu' },
                  src: S.tb4Power } },
  { id: 'base-outdoor', domain: 'ground', ip: 'IP62',
    name: { en: 'Outdoor wheeled base', vi: 'Đế robot bánh xe ngoài trời' },
    desc: { en: 'Wheeled base for orchards, substations and rough ground.',
            vi: 'Đế bánh xe cho vườn cây, trạm biến áp và địa hình gồ ghề.' },
    guide: { g: 20000, ref: 'Clearpath Jackal',
             note: { en: 'maker maximum', vi: 'mức tối đa của nhà sản xuất' },
             src: S.jackal } },
  { id: 'own-ground', domain: 'ground',
    name: { en: 'Your own vehicle, autonomy kit only', vi: 'Phương tiện của bạn, chỉ lắp bộ tự hành' },
    desc: { en: 'We fit the computer, sensors and software to a vehicle you already use.',
            vi: 'Chúng tôi lắp máy tính, cảm biến và phần mềm lên phương tiện bạn đang dùng.' },
    guide: null },
  { id: 'rov-tether', domain: 'underwater', inDev: true,
    name: { en: 'Tethered inspection vehicle, pilot programme', vi: 'Robot kiểm tra có cáp, chương trình thí điểm' },
    desc: { en: 'For dams, reservoirs and fish cages. Built with pilot partners.',
            vi: 'Cho đập, hồ chứa và lồng nuôi cá. Chế tạo cùng các đối tác thí điểm.' },
    guide: { g: 1200, water: true, ref: 'BlueROV2',
             note: { en: 'maker figure in water, with four lights and no ballast', vi: 'số liệu nhà sản xuất trong nước, có bốn đèn và không có vật dằn' },
             src: S.bluerov2 } }
];

/* A part photo is the maker's own product image, cut to 4:3 in assets/img/parts, credited with a link
   to the page it came from, for parts that are one exact maker product. Every other option takes a
   free-licence photo from Wikimedia Commons (builder-photos.mjs, merged at the end of this file). */
const photo = (id, by, src) => ({ img: 'parts/' + id + '.webp', credit: { by, src } });

/* Underwater pressure housing (hash key h). Ratings are for the tube alone. */
export const HOUSINGS = [
  { id: 'acrylic', depth_m: 100, src: [S.tubes], ...photo('acrylic', 'Blue Robotics', S.tubes),
    name: { en: 'Acrylic housing', vi: 'Vỏ chịu áp acrylic' },
    short: { en: 'acrylic housing', vi: 'vỏ acrylic' },
    desc: { en: 'Clear tube rated 100 m, for dives shorter than two weeks.',
            vi: 'Ống trong suốt, định mức 100 m, cho các lần lặn ngắn hơn hai tuần.' } },
  { id: 'aluminium', depth_m: 1000, src: [S.tubes], ...photo('aluminium', 'Blue Robotics', S.tubes),
    name: { en: 'Aluminium housing', vi: 'Vỏ chịu áp nhôm' },
    short: { en: 'aluminium housing', vi: 'vỏ nhôm' },
    desc: { en: 'Tube rated 1,000 m. The other wetted parts then set the depth limit.',
            vi: 'Ống định mức 1.000 m. Khi đó các bộ phận tiếp xúc nước khác quyết định giới hạn độ sâu.' } }
];

/* Tether (hash key t) and length in metres (hash key tl). range_m = Fathom-X data link range.
   Mass is per metre in air; the tether is neutral in fresh water, so it adds no in-water weight. */
export const TETHERS = [
  { id: 'std', range_m: 300, depth_m: 1000, g_per_m: 43, src: [S.fathom, S.bluerov2], ...photo('std', 'Blue Robotics', S.fathom),
    name: { en: 'Standard tether, 7.6 mm', vi: 'Cáp tiêu chuẩn, 7,6 mm' },
    short: { en: 'standard tether', vi: 'Cáp tiêu chuẩn' },
    desc: { en: 'Neutral in fresh water. Data link up to 300 m.',
            vi: 'Nổi trung tính trong nước ngọt. Truyền dữ liệu tới 300 m.' } },
  { id: 'slim', range_m: 200, depth_m: null, g_per_m: 12, src: [S.fathom], ...photo('slim', 'Blue Robotics', S.fathom),
    name: { en: 'Slim tether, 4.0 mm', vi: 'Cáp mảnh, 4,0 mm' },
    short: { en: 'slim tether', vi: 'Cáp mảnh' },
    desc: { en: 'Neutral in fresh water. Data link up to 200 m. No published depth rating.',
            vi: 'Nổi trung tính trong nước ngọt. Truyền dữ liệu tới 200 m. Chưa có định mức độ sâu công bố.' } }
];
export const TETHER_LENGTHS = [25, 50, 100, 150, 200, 250, 300];

/* Wetted parts of the underwater reference vehicle. They count for the depth rating only;
   their mass and power sit inside the platform guide. */
export const BASE_WETTED = [
  { id: 'thrusters', depth_m: 300, src: [S.t200],
    name: { en: 'thrusters of the reference vehicle (T200)', vi: 'chân vịt của xe tham khảo (T200)' } },
  { id: 'lights', depth_m: 500, src: [S.lumen],
    name: { en: 'four lights of the reference vehicle (Lumen)', vi: 'bốn đèn của xe tham khảo (Lumen)' } }
];

/* Which maker figure a power value is. Shown next to the number. */
const Q = {
  typ: { en: 'typical', vi: 'điển hình' },
  avg: { en: 'average', vi: 'trung bình' },
  max: { en: 'maximum', vi: 'tối đa' },
  nom: { en: 'nominal', vi: 'danh định' },
  tx: { en: 'when sending', vi: 'khi phát' },
  mode: { en: 'chosen power mode', vi: 'chế độ công suất đã chọn' },
  sum: { en: 'combined', vi: 'cộng gộp' }
};
const ALL = ['aerial', 'ground', 'underwater'];
const AG = ['aerial', 'ground'];

/* Items for steps 2 to 7.
   step      hash key of the step (c, s, m, r, k, w)
   mass_g    mass in air, grams. mass_water_g = weight in water, grams (underwater parts)
   power_w   maker power figure in watts, power_q says which figure it is
   depth_m   rated depth of a wetted underwater part (null = no published rating)
   onboard   false for kit that stays on the ground (left out of the totals)
   inGuide   true when the reference vehicle already includes the part in its guide figure
   image     camera that produces video or images (rule R23)
   video     link that can carry video (rule R23)
   kind      group inside the step (KINDS)
   airframe  part of the robot body itself (frame, motors, wheels, thrusters, flight pack), left out of
             the totals. A wetted body part still counts for the depth rating
   host      computers an AI accelerator plugs into (rule accelHost)
   nav       sensor that lets the robot localize without GNSS (rule X4)
   group     items in one group exclude each other
   noLoad    carried on the robot but draws no power (a battery)
   vin       input voltage range of the computer carrier, volts (6S regulator rule)
   radio     licence check for this radio in Vietnam (rule R18)
   src       source of every number shown for the item */
const CORE_ITEMS = [
  /* 2 Onboard computer */
  { id: 'nx16', step: 'c', domains: ['aerial'], mass_g: 175, power_w: 25, power_q: Q.mode, vin: [7, 21],
    src: [S.jetsonBoardMass, S.jetsonBoard, S.orinNx], ...photo('nx16', 'Holybro', S.jetsonBoard),
    name: { en: 'NVIDIA Jetson Orin NX 16GB on the Pixhawk Jetson baseboard', vi: 'NVIDIA Jetson Orin NX 16GB trên bo mạch Pixhawk Jetson' },
    desc: { en: 'Mass includes the baseboard and heatsink. Power modes run from 10 to 40 W, and the totals use 25 W. Baseboard input is 7 to 21 V.',
            vi: 'Khối lượng gồm bo mạch và tản nhiệt. Chế độ công suất từ 10 đến 40 W, phần tổng dùng mức 25 W. Điện áp vào của bo mạch từ 7 đến 21 V.' } },
  { id: 'nx8', step: 'c', domains: ['aerial'], mass_g: 175, power_w: 20, power_q: Q.mode, vin: [7, 21],
    src: [S.jetsonBoardMass, S.jetsonBoard, S.orinNx], ...photo('nx8', 'Holybro', S.jetsonBoard),
    name: { en: 'NVIDIA Jetson Orin NX 8GB on the Pixhawk Jetson baseboard', vi: 'NVIDIA Jetson Orin NX 8GB trên bo mạch Pixhawk Jetson' },
    desc: { en: 'For a lighter compute load. Power modes run from 10 to 40 W, and the totals use 20 W.',
            vi: 'Cho tải tính toán nhẹ hơn. Chế độ công suất từ 10 đến 40 W, phần tổng dùng mức 20 W.' } },
  { id: 'nano4', step: 'c', domains: ['aerial'], mass_g: 175, power_w: 10, power_q: Q.mode, vin: [7, 21],
    src: [S.jetsonBoardMass, S.jetsonBoardPx4, S.jetsonBoard, S.jetpack62], ...photo('nx16', 'Holybro', S.jetsonBoard),
    name: { en: 'NVIDIA Jetson Orin Nano 4GB on the Pixhawk Jetson baseboard', vi: 'NVIDIA Jetson Orin Nano 4GB trên bo mạch Pixhawk Jetson' },
    desc: { en: 'The other module sold with this baseboard, for light AI loads at 20 TOPS. Power modes are 7 and 10 W, and the totals use 10 W. JetPack 6.2 adds a 25 W mode.',
            vi: 'Mô-đun còn lại được bán kèm bo mạch này, cho tải AI nhẹ ở mức 20 TOPS. Chế độ công suất là 7 và 10 W, phần tổng dùng mức 10 W. JetPack 6.2 có thêm chế độ 25 W.' } },
  { id: 'nx16g', step: 'c', domains: ['ground'], mass_g: null, power_w: 25, power_q: Q.mode, src: [S.orinNx],
    name: { en: 'NVIDIA Jetson Orin NX 16GB with carrier board', vi: 'NVIDIA Jetson Orin NX 16GB với bo mạch mang' },
    desc: { en: 'For 3D LiDAR mapping and camera AI. The carrier board mass is not published, so mass is not counted.',
            vi: 'Cho lập bản đồ bằng LiDAR 3D và AI trên camera. Khối lượng bo mạch mang chưa được công bố nên chưa được tính.' } },
  { id: 'rpi4', step: 'c', domains: ['ground'], mass_g: null, power_w: 4, power_q: Q.nom, src: [S.tb4Power],
    name: { en: 'Raspberry Pi 4B', vi: 'Raspberry Pi 4B' },
    desc: { en: 'The computer of the indoor reference base (TurtleBot 4). Mass is not published.',
            vi: 'Máy tính của đế tham khảo trong nhà (TurtleBot 4). Khối lượng chưa được công bố.' } },
  { id: 'rpi4nav', step: 'c', domains: ['underwater'], inGuide: true, power_w: 5.07, power_q: Q.sum, src: [S.tb4Power, S.navigator],
    ...photo('rpi4nav', 'Blue Robotics', S.navigator),
    name: { en: 'Raspberry Pi 4 with Navigator flight controller', vi: 'Raspberry Pi 4 với bộ điều khiển Navigator' },
    desc: { en: 'The electronics of the reference vehicle, inside the housing. Power is 4 W nominal for the Pi 4B plus 1.07 W typical for the Navigator.',
            vi: 'Bộ điện tử của xe tham khảo, đặt trong vỏ chịu áp. Công suất gồm 4 W danh định của Pi 4B cộng 1,07 W điển hình của Navigator.' } },
  { id: 'nx16u', step: 'c', domains: ['underwater'], mass_water_g: null, power_w: 30.07, power_q: Q.sum, src: [S.orinNx, S.tb4Power, S.navigator],
    name: { en: 'Reference electronics plus NVIDIA Jetson Orin NX 16GB', vi: 'Bộ điện tử tham khảo cộng NVIDIA Jetson Orin NX 16GB' },
    desc: { en: 'Adds a Jetson for onboard sonar and camera mapping. Power is 5.07 W for the reference electronics plus the 25 W Jetson mode. Fit and cooling are confirmed per project.',
            vi: 'Thêm Jetson để lập bản đồ bằng sonar và camera ngay trên robot. Công suất gồm 5,07 W của bộ điện tử tham khảo cộng chế độ 25 W của Jetson. Việc lắp đặt và tản nhiệt được xác nhận theo từng dự án.' } },

  /* 3 Navigation sensors */
  { id: 'd435i', step: 's', kind: 'cam', domains: AG, nav: true, mass_g: 75, power_w: 3.46, power_q: Q.max, src: [S.d435i, S.d400],
    ...photo('d435i', 'RealSense', S.d435i),
    name: { en: 'RealSense D435i depth camera', vi: 'Camera chiều sâu RealSense D435i' },
    desc: { en: 'Stereo depth with a built-in IMU for visual-inertial odometry. Best from 0.3 to 3 m.',
            vi: 'Đo chiều sâu stereo, có IMU tích hợp cho định vị thị giác quán tính. Tốt nhất trong khoảng 0,3 đến 3 m.' } },
  { id: 'd455', step: 's', kind: 'cam', domains: AG, nav: true, mass_g: 116, power_w: 3.46, power_q: Q.max, src: [S.d400], ...photo('d455', 'RealSense', S.d455),
    name: { en: 'RealSense D455 depth camera', vi: 'Camera chiều sâu RealSense D455' },
    desc: { en: 'Larger stereo depth camera, 124 mm wide.', vi: 'Camera chiều sâu stereo cỡ lớn hơn, rộng 124 mm.' } },
  { id: 'oakd', step: 's', kind: 'cam', domains: AG, nav: true, mass_g: null, power_w: 6, power_q: Q.typ, src: [S.oakDSheet, S.oakD],
    ...photo('oakd', 'Luxonis', 'https://shop.luxonis.com/products/oak-d'),
    name: { en: 'Luxonis OAK-D depth camera with AI', vi: 'Camera chiều sâu Luxonis OAK-D có AI' },
    desc: { en: 'Stereo depth and neural networks on the camera, 4 TOPS. Mass is not published.',
            vi: 'Đo chiều sâu stereo và chạy mạng nơ-ron ngay trên camera, 4 TOPS. Khối lượng chưa được công bố.' } },
  { id: 'oakdpro', step: 's', kind: 'cam', domains: ['ground'], nav: true, mass_g: null, power_w: 5, power_q: Q.nom, src: [S.tb4Power, S.oakDPro],
    ...photo('oakdpro', 'Luxonis', 'https://shop.luxonis.com/products/oak-d-pro'),
    name: { en: 'Luxonis OAK-D Pro depth camera', vi: 'Camera chiều sâu Luxonis OAK-D Pro' },
    desc: { en: 'The camera of the indoor reference base, with an infrared dot projector and flood light. Mass is not published.',
            vi: 'Camera của đế tham khảo trong nhà, có máy chiếu điểm hồng ngoại và đèn chiếu hồng ngoại. Khối lượng chưa được công bố.' } },
  { id: 'zed2i', step: 's', kind: 'cam', domains: AG, nav: true, mass_g: 229, power_w: 1.9, power_q: Q.typ, src: [S.zed2iSheet, S.zed2i],
    ...photo('zed2i', 'Stereolabs', S.zed2i),
    name: { en: 'Stereolabs ZED 2i weatherproof stereo camera', vi: 'Camera stereo chống chịu thời tiết Stereolabs ZED 2i' },
    desc: { en: 'Stereo depth with a built-in IMU, sealed to IP66 against rain and dust. Depth from 0.3 to 20 m with the 2.1 mm lens.',
            vi: 'Đo chiều sâu stereo, có IMU tích hợp, kín nước và bụi chuẩn IP66. Đo chiều sâu từ 0,3 đến 20 m với ống kính 2,1 mm.' } },
  { id: 'mid360', step: 's', kind: 'lidar', domains: AG, nav: true, mass_g: 265, power_w: 6.5, power_q: Q.avg, src: [S.mid360],
    ...photo('mid360', 'Livox', 'https://www.livoxtech.com/mid-360'),
    name: { en: 'Livox Mid-360 3D LiDAR', vi: 'LiDAR 3D Livox Mid-360' },
    desc: { en: '360° 3D scans, 40 m range at 10% reflectivity. Rated IP67.',
            vi: 'Quét 3D 360°, tầm 40 m ở độ phản xạ 10%. Đạt chuẩn IP67.' } },
  { id: 'rplidar', step: 's', kind: 'lidar', domains: ['ground'], nav: true, mass_g: null, power_w: 2.3, power_q: Q.nom, src: [S.tb4Power, S.tb4Features], ...photo('rplidar', 'Slamtec', S.rplidarA1),
    name: { en: 'RPLIDAR A1M8 2D LiDAR', vi: 'LiDAR 2D RPLIDAR A1M8' },
    desc: { en: '360° 2D scans up to 12 m, for indoor maps. Mass is not published.',
            vi: 'Quét 2D 360° tới 12 m, cho bản đồ trong nhà. Khối lượng chưa được công bố.' } },
  { id: 'os1', step: 's', kind: 'lidar', domains: AG, nav: true, mass_g: 500, power_w: 15, power_q: Q.nom, src: [S.os1], ...photo('os1', 'Ouster', S.os1Page),
    name: { en: 'Ouster OS1 3D LiDAR, long range', vi: 'LiDAR 3D Ouster OS1, tầm xa' },
    desc: { en: '360° 3D scans, 90 m range at 10% reflectivity and a 44° vertical view. Rated IP68 and IP69K. Mass is the sensor without its cap, power runs from 10 to 20 W.',
            vi: 'Quét 3D 360°, tầm 90 m ở độ phản xạ 10% và góc nhìn đứng 44°. Đạt chuẩn IP68 và IP69K. Khối lượng là cảm biến chưa có nắp, công suất từ 10 đến 20 W.' } },
  { id: 'gnss', step: 's', kind: 'pos', group: 'gnss', domains: AG, mass_g: 36.8, power_w: 1.0, power_q: Q.max, src: [S.m10], ...photo('gnss', 'Holybro', S.m10),
    name: { en: 'GNSS receiver, used when available (Holybro M10)', vi: 'Bộ thu GNSS, dùng khi có tín hiệu (Holybro M10)' },
    desc: { en: 'Adds satellite position where the sky is open. The robot does not depend on it.',
            vi: 'Bổ sung vị trí vệ tinh ở nơi trời thoáng. Robot không phụ thuộc vào tín hiệu này.' } },
  { id: 'rtk', step: 's', kind: 'pos', group: 'gnss', domains: AG, mass_g: 58, power_w: 1.25, power_q: Q.nom, src: [S.rtkF9p], ...photo('rtk', 'Holybro', S.rtkF9p),
    name: { en: 'RTK GNSS receiver, centimetre position (Holybro H-RTK F9P Helical)', vi: 'Bộ thu GNSS RTK, định vị cỡ centimet (Holybro H-RTK F9P Helical)' },
    desc: { en: 'Position to about 1 cm where the sky is open, with corrections from a base station or a correction network. Power is about 250 mA at 5 V. Takes the place of the standard receiver, and the robot does not depend on it.',
            vi: 'Vị trí chính xác khoảng 1 cm ở nơi trời thoáng, nhờ số hiệu chỉnh từ trạm gốc hoặc mạng hiệu chỉnh. Dòng tiêu thụ khoảng 250 mA ở 5 V. Thay cho bộ thu thông thường, và robot không phụ thuộc vào tín hiệu này.' } },
  { id: 'radar', step: 's', kind: 'near', domains: ['aerial'], mass_g: 110, power_w: 2, power_q: Q.nom, src: [S.usD1], ...photo('radar', 'Ainstein', S.usD1),
    name: { en: 'Radar altimeter, 24 GHz (Ainstein US-D1)', vi: 'Radar đo độ cao 24 GHz (Ainstein US-D1)' },
    desc: { en: 'Measures height from 0.5 to 50 m. Radar keeps working in rain, fog and dust, where cameras and LiDAR struggle. Rated IP67 with sealant.',
            vi: 'Đo độ cao từ 0,5 đến 50 m. Radar vẫn hoạt động trong mưa, sương mù và bụi, khi camera và LiDAR gặp khó. Đạt chuẩn IP67 khi có keo làm kín.' },
    radio: { level: 'info', src: [S.radioExemptText, S.radioExempt2021, S.radioExempt2025, S.usD1],
      title: { en: '24 GHz radar within licence-exempt power', vi: 'Radar 24 GHz trong mức miễn giấy phép' },
      text: { en: 'In 24 to 24.25 GHz, Vietnam exempts general-purpose short-range radio devices up to 100 mW EIRP from licensing. The maker publishes no transmit power, so the radar is checked against this limit before delivery.',
              vi: 'Ở băng 24 đến 24,25 GHz, Việt Nam miễn giấy phép cho thiết bị vô tuyến cự ly ngắn dùng cho mục đích chung tới 100 mW EIRP. Nhà sản xuất không công bố công suất phát, nên radar được kiểm tra theo giới hạn này trước khi bàn giao.' } } },
  { id: 'range', step: 's', kind: 'near', domains: ['aerial'], mass_g: 50, power_w: 1, power_q: Q.max, src: [S.tf02pro, S.tf02proPage],
    ...photo('range', 'Benewake', S.tf02proPage),
    name: { en: 'LiDAR rangefinder, 40 m (Benewake TF02-Pro)', vi: 'Máy đo khoảng cách LiDAR 40 m (Benewake TF02-Pro)' },
    desc: { en: 'Measures height from 0.1 to 40 m on bright surfaces and to 13.5 m on dark ones, for terrain following and soft landings. Rated IP65. Mass includes the cable.',
            vi: 'Đo độ cao từ 0,1 đến 40 m trên bề mặt sáng và tới 13,5 m trên bề mặt tối, để bay bám địa hình và hạ cánh êm. Đạt chuẩn IP65. Khối lượng gồm cả cáp.' } },
  { id: 'flow', step: 's', kind: 'near', domains: ['aerial'], mass_g: 5, power_w: 0.355, power_q: Q.avg, src: [S.arkFlow],
    ...photo('flow', 'ARK Electronics', S.arkFlow),
    name: { en: 'Optical flow and distance sensor (ARK Flow)', vi: 'Cảm biến dòng quang học và khoảng cách (ARK Flow)' },
    desc: { en: 'A downward camera and a distance sensor hold the drone steady close to the ground without GPS. Distance reads up to about 30 m. Power is 71 mA average at 5 V.',
            vi: 'Camera hướng xuống và cảm biến khoảng cách giữ drone ổn định khi bay gần mặt đất mà không cần GPS. Đo khoảng cách tới khoảng 30 m. Dòng tiêu thụ trung bình 71 mA ở 5 V.' } },
  { id: 'dvl', step: 's', kind: 'sound', domains: ['underwater'], nav: true, wetted: true, mass_g: 170, mass_water_g: 105, power_w: 4, power_q: Q.avg,
    surge_w: 35, depth_m: 300, src: [S.dvl, S.dvlPower], ...photo('dvl', 'Water Linked', S.dvl),
    name: { en: 'Water Linked DVL A50 (Doppler velocity log)', vi: 'DVL Water Linked A50 (đo vận tốc Doppler)' },
    desc: { en: 'Measures speed over the bottom from 0.05 to 50 m altitude, for dead reckoning and holding distance to a net.',
            vi: 'Đo vận tốc so với đáy ở độ cao từ 0,05 đến 50 m, dùng để tự định vị và giữ khoảng cách tới lưới.' } },
  { id: 'ping2', step: 's', kind: 'sound', domains: ['underwater'], wetted: true, mass_g: 187, mass_water_g: 100, power_w: 0.5, power_q: Q.typ,
    depth_m: 300, src: [S.ping2], ...photo('ping2', 'Blue Robotics', S.ping2),
    name: { en: 'Ping2 echosounder (altimeter)', vi: 'Máy đo hồi âm Ping2 (đo độ cao so với đáy)' },
    desc: { en: 'Measures distance to the bottom from 0.3 to 100 m.', vi: 'Đo khoảng cách tới đáy từ 0,3 đến 100 m.' } },
  { id: 'ping360', step: 's', kind: 'sound', domains: ['underwater'], nav: true, wetted: true, mass_g: 510, mass_water_g: 175, power_w: 5, power_q: Q.max,
    depth_m: 300, src: [S.ping360], ...photo('ping360', 'Blue Robotics', S.ping360),
    name: { en: 'Ping360 scanning imaging sonar', vi: 'Sonar quét ảnh Ping360' },
    desc: { en: 'Sees nets and structures in murky water, from 0.75 to 50 m.', vi: 'Nhìn thấy lưới và công trình trong nước đục, từ 0,75 đến 50 m.' } },
  { id: 'usbl', step: 's', kind: 'sound', domains: ['underwater'], nav: true, wetted: true, depth_m: null,
    name: { en: 'Acoustic positioning (USBL)', vi: 'Định vị âm học (USBL)' },
    desc: { en: 'Gives an absolute position near the site, with a topside unit that has GNSS. Specified per project.',
            vi: 'Cho vị trí tuyệt đối gần khu vực làm việc, kèm thiết bị trên bờ có GNSS. Xác định theo từng dự án.' } },

  /* 4 Mission payload. Most payloads have no published figures here, so they are specified per project. */
  { id: 'rgb', step: 'm', kind: 'cams', domains: AG, image: true,
    name: { en: 'RGB camera for video and mapping', vi: 'Camera RGB cho video và lập bản đồ' } },
  { id: 'zoom', step: 'm', kind: 'cams', domains: AG, image: true,
    name: { en: 'Zoom inspection camera', vi: 'Camera zoom kiểm tra' } },
  { id: 'thermal', step: 'm', kind: 'cams', domains: AG, image: true,
    name: { en: 'Thermal camera', vi: 'Camera nhiệt' } },
  { id: 'multispec', step: 'm', kind: 'cams', domains: ['aerial'], image: true,
    name: { en: 'Multispectral crop camera', vi: 'Camera đa phổ cho cây trồng' } },
  { id: 'rec', step: 'm', kind: 'data', domains: AG,
    name: { en: 'Onboard recording drive', vi: 'Ổ ghi dữ liệu trên robot' },
    desc: { en: 'Keeps images, video and point clouds on the robot for review after the mission. Specified per project.',
            vi: 'Lưu ảnh, video và đám mây điểm trên robot để xem lại sau nhiệm vụ. Xác định theo từng dự án.' } },
  { id: 'spray', step: 'm', kind: 'work', domains: AG, spray: true,
    name: { en: 'Spray system (tank, pump, nozzles)', vi: 'Hệ thống phun (bình, bơm, béc phun)' } },
  { id: 'cargo', step: 'm', kind: 'work', domains: AG,
    name: { en: 'Cargo hold and release', vi: 'Khoang hàng và cơ cấu thả hàng' } },
  { id: 'lowlight', step: 'm', kind: 'cams', domains: ['underwater'], image: true, inGuide: true, mass_g: 17, power_w: 1.1, power_q: Q.max, src: [S.lowLightCam], ...photo('lowlight', 'Blue Robotics', S.lowLightCam),
    name: { en: 'Low-light HD camera', vi: 'Camera HD ánh sáng yếu' },
    desc: { en: '1080p camera inside the housing, part of the reference vehicle.', vi: 'Camera 1080p đặt trong vỏ chịu áp, thuộc xe tham khảo.' } },
  { id: 'gripper', step: 'm', kind: 'work', domains: ['underwater'], wetted: true, mass_g: 524, mass_water_g: 267, power_w: null, depth_m: 300, src: [S.newton], ...photo('gripper', 'Blue Robotics', S.newton),
    name: { en: 'Newton gripper', vi: 'Tay gắp Newton' },
    desc: { en: 'Picks up dead fish and small objects, 62 mm opening. The maker gives only a 6 A peak, so power is not counted.',
            vi: 'Gắp cá chết và vật nhỏ, độ mở 62 mm. Nhà sản xuất chỉ công bố dòng đỉnh 6 A nên công suất chưa được tính.' } },
  { id: 'sonde', step: 'm', kind: 'work', domains: ['underwater'], wetted: true, depth_m: null,
    name: { en: 'Water-quality sonde', vi: 'Đầu đo chất lượng nước' },
    desc: { en: 'Dissolved oxygen, pH, temperature and turbidity. Specified per project.', vi: 'Đo oxy hòa tan, pH, nhiệt độ và độ đục. Xác định theo từng dự án.' } },

  /* 5 Communication. Underwater builds talk over the tether only. */
  { id: 'sik100', step: 'r', kind: 'telem', domains: AG, group: 'telemetry', mass_g: 23.5, power_w: 0.5, power_q: Q.tx, src: [S.sik], ...photo('sik100', 'Holybro', S.sik),
    name: { en: 'Telemetry radio, 100 mW (433 MHz)', vi: 'Radio telemetry 100 mW (433 MHz)' },
    desc: { en: 'Control and status link to the ground station. Mass includes the antenna.',
            vi: 'Kênh điều khiển và trạng thái tới trạm mặt đất. Khối lượng gồm cả ăng-ten.' },
    radio: { level: 'warn', src: [S.radioExempt2021, S.radioExempt2025, S.sikPower],
      title: { en: 'Set the telemetry radio to licence-exempt power', vi: 'Đặt radio telemetry ở công suất được miễn giấy phép' },
      text: { en: 'This radio sends up to 100 mW. Vietnam exempts radios from licensing only within set limits, 10 to 25 mW ERP at 433.05 to 434.79 MHz depending on device type, and 25 mW ERP at 918.4 to 923 MHz. Set the power and band to fit, counting antenna gain, or apply for a radio licence.',
              vi: 'Radio này phát tới 100 mW. Việt Nam chỉ miễn giấy phép cho thiết bị vô tuyến trong giới hạn quy định, 10 đến 25 mW ERP ở băng 433,05 đến 434,79 MHz tùy loại thiết bị, và 25 mW ERP ở băng 918,4 đến 923 MHz. Hãy đặt công suất và băng tần cho phù hợp, tính cả độ lợi ăng-ten, hoặc xin giấy phép sử dụng tần số.' } } },
  { id: 'sik1w', step: 'r', kind: 'telem', domains: AG, group: 'telemetry', mass_g: 67, power_w: null, src: [S.sik],
    name: { en: 'Long-range telemetry radio, 1 W', vi: 'Radio telemetry tầm xa, 1 W' },
    desc: { en: 'Longer range, but above the licence-exempt power in Vietnam.', vi: 'Tầm xa hơn nhưng vượt công suất được miễn giấy phép tại Việt Nam.' },
    radio: { level: 'block', src: [S.radioExempt2021, S.radioExempt2025, S.sik],
      title: { en: 'A 1 W radio needs a licence in Vietnam', vi: 'Radio 1 W cần giấy phép tại Việt Nam' },
      text: { en: 'A 1 W (1,000 mW) radio is far above the licence-exempt limits in Vietnam, 25 mW ERP at 918.4 to 923 MHz and 10 to 25 mW ERP at 433.05 to 434.79 MHz. Get a radio licence before use, or choose the 100 mW radio set to the exempt limit.',
              vi: 'Radio 1 W (1.000 mW) vượt xa giới hạn miễn giấy phép tại Việt Nam, 25 mW ERP ở băng 918,4 đến 923 MHz và 10 đến 25 mW ERP ở băng 433,05 đến 434,79 MHz. Cần có giấy phép sử dụng tần số trước khi dùng, hoặc chọn radio 100 mW đặt ở mức được miễn.' } } },
  { id: 'ip24', step: 'r', kind: 'link', domains: AG, video: true,
    name: { en: '2.4 GHz IP link for video and data', vi: 'Đường truyền IP 2,4 GHz cho video và dữ liệu' },
    radio: { level: 'info', src: [S.radioExempt2021, S.radioExempt2025],
      title: { en: '2.4 GHz link within licence-exempt power', vi: 'Đường truyền 2,4 GHz trong mức miễn giấy phép' },
      text: { en: 'In 2400 to 2483.5 MHz, Vietnam exempts remote control links up to 100 mW EIRP from licensing. Wi-Fi type links are exempt up to 200 mW EIRP when they use frequency hopping, and up to 10 mW per MHz EIRP otherwise. The link must stay inside these limits.',
              vi: 'Ở băng 2400 đến 2483,5 MHz, Việt Nam miễn giấy phép cho điều khiển từ xa tới 100 mW EIRP. Đường truyền kiểu Wi-Fi được miễn tới 200 mW EIRP khi dùng nhảy tần, và tới 10 mW trên mỗi MHz EIRP với kiểu điều chế khác. Đường truyền phải nằm trong các giới hạn này.' } } },
  { id: 'mesh', step: 'r', kind: 'link', domains: AG, video: true,
    name: { en: 'Mesh radio between robots and base', vi: 'Radio mesh giữa các robot và trạm' },
    radio: { level: 'warn', src: [S.radioExempt2021, S.radioExempt2025],
      title: { en: 'Check the mesh radio band', vi: 'Kiểm tra băng tần của radio mesh' },
      text: { en: 'Each mesh radio model is checked against the licence-exempt rows in Vietnam. Without a licence it must stay within them, for example Wi-Fi type links up to 1 W EIRP at 5470 to 5850 MHz. At 2400 to 2483.5 MHz the limit is 200 mW EIRP with frequency hopping and 10 mW per MHz EIRP otherwise.',
              vi: 'Mỗi mẫu radio mesh cần được đối chiếu với danh mục miễn giấy phép tại Việt Nam. Nếu không có giấy phép, radio phải nằm trong các giới hạn đó, ví dụ đường truyền kiểu Wi-Fi tới 1 W EIRP ở băng 5470 đến 5850 MHz. Ở băng 2400 đến 2483,5 MHz, giới hạn là 200 mW EIRP khi dùng nhảy tần và 10 mW trên mỗi MHz EIRP với kiểu điều chế khác.' } } },
  { id: 'cell', step: 'r', kind: 'mobile', domains: AG, video: true,
    name: { en: '4G or 5G modem', vi: 'Modem 4G hoặc 5G' },
    desc: { en: 'Uses the mobile network where it exists, as an extra link. Specified per project.',
            vi: 'Dùng mạng di động ở nơi có sóng, làm kết nối bổ sung. Xác định theo từng dự án.' } },
  { id: 'satmsg', step: 'r', kind: 'sat', domains: AG, src: [S.rockblock], ...photo('satmsg', 'Ground Control', S.rockblock),
    name: { en: 'Satellite messaging for status and alerts', vi: 'Nhắn tin vệ tinh cho trạng thái và cảnh báo' },
    desc: { en: 'Short position and status messages from anywhere, at most 340 bytes each (Iridium SBD).',
            vi: 'Tin nhắn ngắn về vị trí và trạng thái từ bất cứ đâu, tối đa 340 byte mỗi tin (Iridium SBD).' } },
  { id: 'fxti', step: 'r', kind: 'topside', domains: ['underwater'], onboard: false, mass_g: 462, src: [S.fxti], ...photo('fxti', 'Blue Robotics', S.fxti),
    name: { en: 'Fathom-X tether interface (topside)', vi: 'Bộ giao tiếp cáp Fathom-X (trên bờ)' },
    desc: { en: 'Connects the tether to the topside laptop over USB or Ethernet, powered over USB.',
            vi: 'Nối cáp với máy tính trên bờ qua USB hoặc Ethernet, cấp nguồn qua USB.' } },

  /* 6 Power and field kit. Everything here stays on the ground except the larger battery. */
  { id: 'batt', step: 'k', kind: 'pack', domains: AG, onboard: false,
    name: { en: 'Spare battery packs', vi: 'Pin dự phòng' } },
  { id: 'bigbatt', step: 'k', kind: 'pack', domains: ['ground'], noLoad: true,
    name: { en: 'Larger battery on the robot', vi: 'Pin dung lượng lớn hơn trên robot' },
    desc: { en: 'Carried on the robot for longer patrols, so it counts in the totals. Specified per project.',
            vi: 'Lắp trên robot cho các ca tuần tra dài hơn, nên được tính vào tổng. Xác định theo từng dự án.' } },
  { id: 'uwbatt', step: 'k', kind: 'pack', domains: ['underwater'], onboard: false, mass_g: 1152, energy_wh: 266.4, src: [S.rovBattery, S.bluerov2], ...photo('uwbatt', 'Blue Robotics', S.rovBattery),
    name: { en: 'Spare vehicle battery, 14.8 V 18 Ah', vi: 'Pin dự phòng cho robot, 14,8 V 18 Ah' },
    desc: { en: 'Li-ion pack of 266.4 Wh, the pack the reference vehicle uses.', vi: 'Pin Li-ion 266,4 Wh, loại pin xe tham khảo sử dụng.' } },
  { id: 'charger', step: 'k', kind: 'base', domains: ALL, onboard: false,
    name: { en: 'Field charger', vi: 'Bộ sạc hiện trường' } },
  { id: 'gcs', step: 'k', kind: 'base', domains: AG, onboard: false,
    name: { en: 'Ground control laptop with offline maps', vi: 'Máy tính điều khiển mặt đất có bản đồ ngoại tuyến' },
    desc: { en: 'Plans and monitors missions with no internet at the site.', vi: 'Lập kế hoạch và theo dõi nhiệm vụ khi hiện trường không có internet.' } },
  { id: 'topside', step: 'k', kind: 'base', domains: ['underwater'], onboard: false,
    name: { en: 'Topside laptop and gamepad', vi: 'Máy tính trên bờ và tay cầm điều khiển' } },
  { id: 'reel', step: 'k', kind: 'base', domains: ['underwater'], onboard: false,
    name: { en: 'Tether reel', vi: 'Tang cuốn cáp' } },
  { id: 'solar', step: 'k', kind: 'base', domains: ALL, onboard: false,
    name: { en: 'Off-grid charging, solar or generator', vi: 'Sạc không cần lưới điện, bằng pin mặt trời hoặc máy phát' } },
  { id: 'case', step: 'k', kind: 'base', domains: ALL, onboard: false,
    name: { en: 'Rugged transport case', vi: 'Thùng vận chuyển chắc chắn' } },

  /* 7 Software and support */
  { id: 'slam', step: 'w', domains: ALL, onboard: false,
    name: { en: 'Onboard mapping and localization (SLAM)', vi: 'Lập bản đồ và định vị trên robot (SLAM)' },
    desc: { en: 'Builds a map and tracks position on the robot, without GPS.', vi: 'Tạo bản đồ và theo dõi vị trí ngay trên robot, không cần GPS.' } },
  { id: 'ros2', step: 'w', domains: ALL, onboard: false,
    name: { en: 'ROS 2 source workspace', vi: 'Mã nguồn ROS 2' },
    desc: { en: 'Open ROS 2 packages your team can read, change and extend.', vi: 'Các gói ROS 2 mở để đội của bạn đọc, sửa và mở rộng.' } },
  { id: 'sim', step: 'w', domains: AG, onboard: false,
    name: { en: 'Simulation model', vi: 'Mô hình mô phỏng' },
    desc: { en: 'Try missions in simulation before the first field test.', vi: 'Chạy thử nhiệm vụ trong mô phỏng trước lần thử thực địa đầu tiên.' } },
  { id: 'train', step: 'w', domains: ALL, onboard: false,
    name: { en: 'Operator training', vi: 'Đào tạo vận hành' },
    desc: { en: 'Training for your team, in English or Vietnamese.', vi: 'Đào tạo cho đội của bạn, bằng tiếng Anh hoặc tiếng Việt.' } },
  { id: 'support', step: 'w', domains: ALL, onboard: false,
    name: { en: 'Support and repairs', vi: 'Hỗ trợ và sửa chữa' },
    desc: { en: 'Documentation, help and repairs after hand-over.', vi: 'Tài liệu, hỗ trợ và sửa chữa sau bàn giao.' } },

  /* Not selectable. Added to "not counted" when a 6S pack meets the Jetson baseboard. */
  { id: 'ubec', step: null, domains: [], hidden: true,
    name: { en: 'Voltage regulator (UBEC) for the computer', vi: 'Bộ hạ áp (UBEC) cho máy tính' } }
];

export const ITEMS = [...CORE_ITEMS, ...PARTS];

/* Job presets. A preset sets the robot type and suggested parts; the user can change all of it.
   Ids are used in links such as builder.html#preset=power-line. */
export const PRESETS = [
  { id: 'power-line', name: { en: 'Power lines and substations', vi: 'Đường dây điện và trạm biến áp' },
    d: 'aerial', p: 'quad-650', c: 'nx16', s: ['mid360', 'd435i', 'gnss'], m: ['zoom', 'thermal'],
    r: ['sik100', 'ip24'], k: ['batt', 'charger', 'gcs'], w: ['slam', 'train', 'support'] },
  { id: 'dam', name: { en: 'Dams and reservoirs', vi: 'Đập và hồ chứa' },
    d: 'underwater', p: 'rov-tether', c: 'rpi4nav', s: ['dvl', 'ping2', 'ping360'], m: ['lowlight'],
    r: ['fxti'], k: ['uwbatt', 'topside', 'reel'], w: ['slam', 'train', 'support'], h: 'aluminium', t: 'std', tl: 150 },
  { id: 'disaster', name: { en: 'Storm and flood response', vi: 'Ứng phó bão lũ' },
    d: 'aerial', p: 'quad-500', c: 'nx16', s: ['d435i', 'gnss'], m: ['rgb', 'thermal'],
    r: ['sik100', 'ip24', 'satmsg'], k: ['batt', 'charger', 'gcs', 'solar'], w: ['slam', 'train', 'support'] },
  { id: 'orchard', name: { en: 'Hill farms and orchards', vi: 'Nông nghiệp đồi dốc và vườn cây ăn quả' },
    d: 'ground', p: 'base-outdoor', c: 'nx16g', s: ['mid360', 'd435i', 'gnss'], m: ['spray'],
    r: ['ip24', 'cell'], k: ['batt', 'charger', 'gcs'], w: ['slam', 'train', 'support'] },
  { id: 'fish-cage', name: { en: 'Fish cages and sea farms', vi: 'Lồng cá và nuôi biển' },
    d: 'underwater', p: 'rov-tether', c: 'rpi4nav', s: ['dvl', 'ping360'], m: ['lowlight', 'gripper'],
    r: ['fxti'], k: ['uwbatt', 'topside', 'reel'], w: ['slam', 'train', 'support'], h: 'acrylic', t: 'std', tl: 100 },
  { id: 'logistics', name: { en: 'Mountain logistics', vi: 'Vận chuyển vùng núi' },
    d: 'aerial', p: 'own-air', c: 'nx16', s: ['d435i', 'mid360', 'gnss'], m: ['cargo'],
    r: ['sik100', 'cell', 'satmsg'], k: ['gcs'], w: ['slam', 'train', 'support'] },
  { id: 'research', name: { en: 'Research and teaching', vi: 'Nghiên cứu và giảng dạy' },
    d: 'aerial', p: 'quad-lab', c: 'nx16', s: ['d435i'], m: [],
    r: ['sik100', 'ip24'], k: ['batt', 'charger'], w: ['slam', 'ros2', 'sim', 'train'] },
  /* Close inspection where GNSS is blocked. No GNSS on purpose. The logs hold no data on
     propeller guards or aerial lights, so neither is offered. */
  { id: 'structures', name: { en: 'Bridges, tunnels and plants', vi: 'Cầu, hầm và nhà máy' },
    d: 'aerial', p: 'quad-500', c: 'nx16', s: ['d435i', 'mid360'], m: ['rgb', 'rec'],
    r: ['sik100', 'ip24'], k: ['batt', 'charger', 'gcs'], w: ['slam', 'train', 'support'] },
  /* Close, no-contact survey of old buildings. GNSS helps outside, the map carries the flight under eaves and in halls. */
  { id: 'heritage', name: { en: 'Historic buildings and heritage sites', vi: 'Di tích và công trình lịch sử' },
    d: 'aerial', p: 'quad-500', c: 'nx16', s: ['d435i', 'mid360', 'gnss'], m: ['rgb', 'rec'],
    r: ['sik100', 'ip24'], k: ['batt', 'charger', 'gcs', 'case'], w: ['slam', 'train', 'support'] },
  /* Indoor rounds between racks, no satellite signal at all. */
  { id: 'warehouse', name: { en: 'Warehouses and logistics hubs', vi: 'Kho hàng và trung tâm logistics' },
    d: 'ground', p: 'base-indoor', c: 'nx16g', s: ['oakdpro', 'rplidar'], m: ['rgb', 'thermal', 'rec'],
    r: ['ip24'], k: ['charger', 'gcs'], w: ['slam', 'train', 'support'] },
  { id: 'patrol', name: { en: 'Site security patrol', vi: 'Tuần tra an ninh' },
    d: 'ground', p: 'base-outdoor', c: 'nx16g', s: ['mid360'], m: ['rgb', 'thermal', 'rec'],
    r: ['cell', 'ip24'], k: ['bigbatt', 'charger', 'gcs'], w: ['slam', 'train', 'support'] },
  /* Navigation and sensing only, no weapon-related module, no dependence on GNSS. */
  { id: 'defense', name: { en: 'Defence, when GPS is jammed', vi: 'Quốc phòng, khi GPS bị gây nhiễu' },
    d: 'aerial', p: 'quad-500', c: 'nx16', s: ['d435i', 'mid360'], m: ['rgb', 'thermal'],
    r: ['sik100', 'ip24'], k: ['batt', 'charger', 'gcs'], w: ['slam', 'ros2', 'sim', 'train'] }
];

/* Starting parts when a robot type is picked without a job. */
export const DEFAULTS = {
  aerial: { p: 'quad-500', f: [], c: 'nx16', a: [], s: ['d435i', 'gnss'], m: [], r: ['sik100'], k: [], w: ['slam'] },
  ground: { p: 'base-indoor', f: [], c: 'rpi4', a: [], s: ['oakdpro', 'rplidar'], m: [], r: ['ip24'], k: [], w: ['slam'] },
  underwater: { p: 'rov-tether', f: [], c: 'rpi4nav', a: [], s: ['dvl', 'ping2'], m: ['lowlight'], r: ['fxti'], k: [], w: ['slam'],
                h: 'aluminium', t: 'std', tl: 100 }
};

/* Interface strings. {name} marks a value filled in by builder-core.mjs t(). */
export const UI = {
  robotType: { en: 'Robot type', vi: 'Loại robot' },
  startView: { en: 'Start', vi: 'Bắt đầu' },
  sendView: { en: 'Review and send', vi: 'Xem lại và gửi' },
  sendHint: { en: 'Check the build, add notes for the engineer, then send it by email or Zalo. Nothing is sent until you press a button.',
              vi: 'Kiểm tra cấu hình, thêm ghi chú cho kỹ sư, rồi gửi qua email hoặc Zalo. Không có gì được gửi đi cho tới khi bạn bấm nút.' },
  back: { en: 'Back', vi: 'Quay lại' },
  next: { en: 'Next', vi: 'Tiếp' },
  sendBuild: { en: 'Send this build', vi: 'Gửi cấu hình này' },
  reviewParts: { en: 'Review the parts', vi: 'Xem lại các bộ phận' },
  beforeSend: { en: 'Before you send', vi: 'Trước khi gửi' },
  openStep: { en: 'Open step {step}', vi: 'Mở bước {step}' },
  change: { en: 'change', vi: 'thay đổi' },
  housing: { en: 'Housing', vi: 'Vỏ chịu áp' },
  optional: { en: '(optional)', vi: '(tùy chọn)' },
  tether: { en: 'Tether', vi: 'Cáp' },
  tetherLength: { en: 'Tether length', vi: 'Chiều dài cáp' },
  tetherHint: { en: 'Underwater robots talk to the surface over the tether. Radio does not reach below the surface.',
                vi: 'Robot dưới nước liên lạc với mặt nước qua cáp. Sóng vô tuyến không xuống được dưới mặt nước.' },
  lightsNote: { en: 'Four subsea lights are part of the reference vehicle and of its 1,200 g guide.',
                vi: 'Bốn đèn dưới nước thuộc xe tham khảo và đã nằm trong mức tham khảo 1.200 g.' },
  notesLabel: { en: 'Tell us about the site, the job and the timing', vi: 'Cho chúng tôi biết về địa điểm, công việc và thời gian' },
  notesPrivacy: { en: 'Notes stay on this page. They are not saved in the build link, and they leave your device only when you email or copy the build.',
                  vi: 'Ghi chú chỉ nằm trên trang này. Ghi chú không được lưu trong liên kết cấu hình và chỉ rời khỏi thiết bị khi bạn gửi email hoặc sao chép cấu hình.' },
  sheet: { en: 'Build sheet', vi: 'Bảng cấu hình' },
  viewSheet: { en: 'View build sheet', vi: 'Xem bảng cấu hình' },
  close: { en: 'Close', vi: 'Đóng' },
  job: { en: 'Job', vi: 'Công việc' },
  none: { en: 'None selected', vi: 'Chưa chọn' },
  massTitle: { en: 'Mass of listed modules', vi: 'Khối lượng các mô-đun đã chọn' },
  waterTitle: { en: 'In-water weight of listed modules', vi: 'Trọng lượng trong nước của các mô-đun đã chọn' },
  powerTitle: { en: 'Electronics power', vi: 'Công suất thiết bị điện tử' },
  depthTitle: { en: 'Depth rating of selected parts', vi: 'Độ sâu định mức của các bộ phận đã chọn' },
  about: { en: 'about {v}', vi: 'khoảng {v}' },
  guideLine: { en: 'Guide {g} g, {ref} {note}', vi: 'Mức tham khảo {g} g, {ref}, {note}' },
  supplyLine: { en: 'Supply {w} W, {ref} {note}', vi: 'Nguồn cấp {w} W, {ref}, {note}' },
  within: { en: 'Within guide', vi: 'Trong mức tham khảo' },
  above: { en: 'Above guide', vi: 'Vượt mức tham khảo' },
  withinSupply: { en: 'Within supply', vi: 'Trong giới hạn nguồn' },
  aboveSupply: { en: 'Above supply', vi: 'Vượt giới hạn nguồn' },
  noGuide: { en: 'No guide figure for this platform. An engineer checks the payload.',
             vi: 'Nền tảng này chưa có số liệu tham khảo. Kỹ sư sẽ kiểm tra tải trọng.' },
  limitedBy: { en: 'Limited by {parts}', vi: 'Giới hạn bởi {parts}' },
  unrated: { en: 'No published depth rating for {parts}', vi: 'Chưa có định mức độ sâu công bố cho {parts}' },
  notCountedMass: { en: 'Mass not counted, no published figure', vi: 'Khối lượng chưa tính, chưa có số liệu công bố' },
  notCountedPower: { en: 'Power not counted, no published figure', vi: 'Công suất chưa tính, chưa có số liệu công bố' },
  inGuideNote: { en: 'The vehicle electronics, camera and four lights are inside the guide figure.',
                 vi: 'Bộ điện tử, camera và bốn đèn của xe đã nằm trong mức tham khảo.' },
  powerNote: { en: 'Sum of maker figures, typical, average or maximum per part.',
               vi: 'Tổng các số liệu nhà sản xuất, mức điển hình, trung bình hoặc tối đa tùy bộ phận.' },
  disclaimer: { en: 'Flight time, runtime and price depend on the final build. An engineer confirms them in your quote.',
                vi: 'Thời gian bay, thời gian hoạt động và giá phụ thuộc vào cấu hình cuối cùng. Kỹ sư sẽ xác nhận trong báo giá gửi bạn.' },
  checks: { en: 'Checks', vi: 'Kiểm tra' },
  noChecks: { en: 'No issues found for these parts.', vi: 'Chưa thấy vấn đề với các bộ phận này.' },
  block: { en: 'Must fix', vi: 'Cần sửa' },
  warn: { en: 'Warning', vi: 'Cảnh báo' },
  info: { en: 'Note', vi: 'Lưu ý' },
  blockNote: { en: 'Must-fix items do not stop you sending the build. An engineer goes through them with you.',
               vi: 'Các mục cần sửa không ngăn bạn gửi cấu hình. Kỹ sư sẽ cùng bạn xử lý.' },
  sources: { en: 'Sources', vi: 'Nguồn' },
  sitePage: { en: 'our platforms page', vi: 'trang nền tảng của chúng tôi' },
  imageFrom: { en: 'Image from {by}', vi: 'Ảnh từ {by}' },
  imageExample: { en: 'Example image from {by}', vi: 'Ảnh minh họa từ {by}' },
  photoBy: { en: 'Photo by', vi: 'Ảnh của' },
  photoExample: { en: 'Example photo by', vi: 'Ảnh minh họa của' },
  viewPhoto: { en: 'View a larger photo of {name}', vi: 'Xem ảnh lớn của {name}' },
  mass: { en: 'Mass', vi: 'Khối lượng' },
  inWater: { en: 'In water', vi: 'Trong nước' },
  power: { en: 'Power', vi: 'Công suất' },
  depth: { en: 'Rated depth', vi: 'Độ sâu định mức' },
  energy: { en: 'Energy', vi: 'Năng lượng' },
  payloadGuide: { en: 'Payload guide', vi: 'Tải trọng tham khảo' },
  waterGuide: { en: 'In-water payload guide', vi: 'Tải trọng tham khảo trong nước' },
  supply: { en: 'Supply limit', vi: 'Giới hạn nguồn' },
  dataLink: { en: 'Data link', vi: 'Truyền dữ liệu' },
  perMetre: { en: '{g} g per metre in air', vi: '{g} g mỗi mét trong không khí' },
  partOfVehicle: { en: 'Part of the reference vehicle', vi: 'Thuộc xe tham khảo' },
  specified: { en: 'Specified per project', vi: 'Xác định theo từng dự án' },
  topside: { en: 'Stays topside', vi: 'Đặt trên bờ' },
  confirmed: { en: 'Confirmed per build', vi: 'Xác nhận theo từng cấu hình' },
  inDevTitle: { en: 'Underwater line, in development.', vi: 'Dòng robot dưới nước đang được phát triển.' },
  inDevText: { en: 'We build these with pilot partners. Your build sheet starts that conversation.',
               vi: 'Chúng tôi chế tạo cùng các đối tác thí điểm. Bảng cấu hình của bạn là bước mở đầu cho cuộc trao đổi đó.' },
  copyLink: { en: 'Copy link', vi: 'Sao chép liên kết' },
  print: { en: 'Print or save as PDF', vi: 'In hoặc lưu thành PDF' },
  email: { en: 'Email this build', vi: 'Gửi cấu hình qua email' },
  zalo: { en: 'Copy for Zalo', vi: 'Sao chép để gửi Zalo' },
  startOver: { en: 'Start over', vi: 'Làm lại từ đầu' },
  linkCopied: { en: 'Link copied. Anyone who opens it sees this build.',
                vi: 'Đã sao chép liên kết. Ai mở liên kết cũng thấy đúng cấu hình này.' },
  copyFailed: { en: 'This browser blocked copying. Copy the address from the address bar instead.',
                vi: 'Trình duyệt đã chặn sao chép. Hãy sao chép địa chỉ trên thanh địa chỉ.' },
  zaloCopied: { en: 'Build copied. Open Zalo and paste it into a chat with us.',
                vi: 'Đã sao chép cấu hình. Hãy mở Zalo và dán vào cuộc trò chuyện với chúng tôi.' },
  zaloFailed: { en: 'This browser blocked copying. Use Email this build, or send us the address of this page.',
                vi: 'Trình duyệt đã chặn sao chép. Hãy dùng Gửi cấu hình qua email, hoặc gửi cho chúng tôi địa chỉ trang này.' },
  openZalo: { en: 'Open Zalo', vi: 'Mở Zalo' },
  emailOpening: { en: 'Opening your email app. If nothing opens, use Copy link or Copy for Zalo.',
                  vi: 'Đang mở ứng dụng email. Nếu không có gì mở ra, hãy dùng Sao chép liên kết hoặc Sao chép để gửi Zalo.' },
  startedOver: { en: 'Started over with the suggested aerial build. Notes were cleared.',
                 vi: 'Đã làm lại từ đầu với cấu hình robot bay gợi ý. Ghi chú đã được xóa.' },
  presetLoaded: { en: 'Loaded the suggested parts for {job}.',
                  vi: 'Đã nạp các bộ phận gợi ý cho {job}.' },
  domainChanged: { en: 'Switched to {domain}. Parts were reset to the suggested parts for this type.',
                   vi: 'Đã chuyển sang {domain}. Các bộ phận được đặt lại theo gợi ý cho loại này.' },
  domainRestored: { en: 'Switched to {domain}. The parts you chose earlier for this type are back.',
                    vi: 'Đã chuyển sang {domain}. Các bộ phận bạn chọn trước đó cho loại này đã được khôi phục.' },
  partsTitle: { en: 'Parts', vi: 'Bộ phận' },
  notPublished: { en: 'Not published', vi: 'Chưa công bố' },
  noFigures: { en: 'No published figures for these modules yet', vi: 'Các mô-đun này chưa có số liệu công bố' },
  inDevLink: { en: 'About the underwater line', vi: 'Về dòng robot dưới nước' },
  checksNow: { en: 'Checks updated. {counts}.', vi: 'Đã cập nhật kiểm tra. {counts}.' },
  parts1: { en: '1 part', vi: '1 bộ phận' },
  partsN: { en: '{n} parts', vi: '{n} bộ phận' },
  block1: { en: '1 must fix', vi: '1 mục cần sửa' },
  blockN: { en: '{n} must fix', vi: '{n} mục cần sửa' },
  warn1: { en: '1 warning', vi: '1 cảnh báo' },
  warnN: { en: '{n} warnings', vi: '{n} cảnh báo' },
  noWarnings: { en: 'No warnings', vi: 'Không có cảnh báo' },
  date: { en: 'Date', vi: 'Ngày' },
  page: { en: 'Page', vi: 'Trang' },
  yourNotes: { en: 'Your notes', vi: 'Ghi chú của bạn' },
  mailTitle: { en: 'Robot build from the {brand} website', vi: 'Cấu hình robot từ trang web {brand}' },
  mailSubject: { en: 'Robot build request, {type}, {platform}', vi: 'Yêu cầu cấu hình robot, {type}, {platform}' },
  mailLink: { en: 'Open this build', vi: 'Mở cấu hình này' },
  mailCut: { en: 'The text was cut to fit the email. The link above opens the full build.',
             vi: 'Nội dung đã được rút gọn cho vừa email. Liên kết ở trên mở đầy đủ cấu hình.' }
};

/* Rule texts. Levels are block (must fix), warn and info. Every rule names its sources.
   Codes in comments (R1, R18, X4 ...) are the rule ids in research-vn-components and
   research-ref-taxonomy. */
export const RULES = {
  /* A-R1 and R14, payload mass against the platform guide */
  massGuide: { level: 'warn',
    title: { en: 'Modules above the payload guide', vi: 'Các mô-đun vượt tải trọng tham khảo' },
    text: { en: 'The listed modules weigh about {mass} g, above the {guide} g guide for this platform class ({ref}, {note}). Remove a module or choose a larger platform. Modules not counted add to this.',
            vi: 'Các mô-đun đã chọn nặng khoảng {mass} g, vượt mức tham khảo {guide} g của loại nền tảng này ({ref}, {note}). Hãy bỏ bớt mô-đun hoặc chọn nền tảng lớn hơn. Các mô-đun chưa tính còn làm tăng thêm khối lượng.' } },
  /* Drone parts other than the reference kit */
  kitChanged: { level: 'info', src: [S.x500, S.x650],
    title: { en: 'Drone parts differ from the reference kit', vi: 'Bộ phận drone khác bộ kit tham khảo' },
    text: { en: 'The payload guide comes from the reference kit. With another frame, motors, propellers, flight controller or flight battery, an engineer works out the payload and flight time again for your quote.',
            vi: 'Mức tải tham khảo lấy từ bộ kit tham khảo. Khi dùng khung, động cơ, cánh quạt, bộ điều khiển bay hoặc pin bay khác, kỹ sư sẽ tính lại tải trọng và thời gian bay trong báo giá.' } },
  /* B2, underwater buoyancy */
  waterGuide: { level: 'warn',
    title: { en: 'In-water weight above the buoyancy guide', vi: 'Trọng lượng trong nước vượt mức tham khảo' },
    text: { en: 'The listed modules weigh about {mass} g in water, above the {guide} g guide ({ref}, {note}). Remove a module or plan extra buoyancy.',
            vi: 'Các mô-đun đã chọn nặng khoảng {mass} g trong nước, vượt mức tham khảo {guide} g ({ref}, {note}). Hãy bỏ bớt mô-đun hoặc bổ sung phao nổi.' } },
  /* B10, rail check on the indoor base */
  powerIndoor: { level: 'warn', src: [S.tb4Power],
    title: { en: 'Electronics above the indoor base supply', vi: 'Thiết bị điện tử vượt nguồn của đế trong nhà' },
    text: { en: 'The listed modules draw about {power} W, above the {limit} W that the indoor reference base ({ref}) supplies in total. Choose lower-power modules or the outdoor base.',
            vi: 'Các mô-đun đã chọn tiêu thụ khoảng {power} W, vượt mức {limit} W mà đế tham khảo trong nhà ({ref}) cấp tổng cộng. Hãy chọn mô-đun tiết kiệm điện hơn hoặc đế ngoài trời.' } },
  /* R1, spraying needs heavy lift */
  sprayBlock: { level: 'block', src: [S.agrasT100, S.xagP150, S.xagR200],
    title: { en: 'A spray system needs a heavy-lift drone', vi: 'Hệ thống phun cần drone tải nặng' },
    text: { en: 'A spray drone must carry the full tank, about 1 kg per litre, plus the pump. Farm spray drones such as the XAG P150 and DJI Agras T100 carry tanks of 60 to 100 L. Choose your own heavy-lift airframe, or a ground robot with the sprayer.',
            vi: 'Drone phun phải mang cả bình đầy, khoảng 1 kg mỗi lít, cộng với bơm. Các drone phun nông nghiệp như XAG P150 và DJI Agras T100 mang bình 60 đến 100 L. Hãy chọn khung drone tải nặng của bạn, hoặc robot mặt đất gắn hệ thống phun.' } },
  sprayHeavy: { level: 'warn', src: [S.x650, S.agrasT100, S.xagP150],
    title: { en: 'Only a small tank fits the 650 class', vi: 'Loại 650 chỉ mang được bình nhỏ' },
    text: { en: 'The 650 class guide is about 3,100 g in total. At about 1 kg per litre, the tank, pump and other modules must all fit inside it, so the tank stays small. Farm spray drones carry 60 to 100 L. For field spraying, use a heavy-lift airframe or a ground robot.',
            vi: 'Mức tham khảo của loại 650 là khoảng 3.100 g cho toàn bộ tải. Với khoảng 1 kg mỗi lít, bình, bơm và các mô-đun khác đều phải nằm trong mức này, nên bình chỉ nhỏ. Drone phun nông nghiệp mang 60 đến 100 L. Để phun đồng ruộng, hãy dùng khung tải nặng hoặc robot mặt đất.' } },
  sprayOwn: { level: 'warn', src: [S.agrasT100, S.xagP150],
    title: { en: 'Check your airframe payload for spraying', vi: 'Kiểm tra tải trọng khung drone của bạn khi phun' },
    text: { en: 'Your airframe must carry the full tank, about 1 kg per litre, plus the pump and the modules listed here.',
            vi: 'Khung drone của bạn phải mang được cả bình đầy, khoảng 1 kg mỗi lít, cộng với bơm và các mô-đun đã chọn.' } },
  /* R2, wash-down and cleaning for sprayers */
  washdown: { level: 'warn', src: [S.xagP150, S.sprayCare],
    title: { en: 'Wash-down rating and daily cleaning', vi: 'Chuẩn chịu rửa và vệ sinh hằng ngày' },
    text: { en: 'Spraying needs parts rated for wash-down (IPX6K class) and a daily cleaning routine, because chemicals corrode motors and connectors.',
            vi: 'Việc phun cần các bộ phận đạt chuẩn chịu rửa (cấp IPX6K) và quy trình vệ sinh hằng ngày, vì hóa chất ăn mòn động cơ và đầu nối.' },
    extraIp: { en: ' The outdoor reference base is rated {ip}.', vi: ' Đế tham khảo ngoài trời đạt chuẩn {ip}.' } },
  /* R4, pesticides for spray flights */
  pesticide: { level: 'info', src: [S.decree288, S.pesticides],
    title: { en: 'Pesticides and permits for spray flights', vi: 'Thuốc bảo vệ thực vật và giấy phép cho chuyến bay phun' },
    text: { en: 'Spray flights need the same registration, pilot licence and permits as other drone flights. Agricultural permits can last up to 180 days. Use pesticides registered for drone application. Circular 28/2026/TT-BNNMT added the first six.',
            vi: 'Chuyến bay phun cần đăng ký, giấy phép người điều khiển và giấy phép bay như các chuyến bay drone khác. Giấy phép bay nông nghiệp có thể kéo dài tới 180 ngày. Hãy dùng thuốc bảo vệ thực vật đã được đăng ký cho phun bằng drone. Thông tư 28/2026/TT-BNNMT đã bổ sung sáu loại đầu tiên.' } },
  /* R21, any aerial build. Wording follows research-vn-regulation.md section 8 */
  droneRules: { level: 'info', src: [S.droneLaw, S.decree288, S.decree288En],
    title: { en: 'Registration, pilot licence and flight permits', vi: 'Đăng ký, giấy phép người điều khiển và giấy phép bay' },
    text: { en: "Drones in Vietnam fall under the Law on People's Air Defence and Decree 288/2025/NĐ-CP. Since 1 July 2026 every drone must be registered with the police. Pilots of drones of 0.25 kg or more need a licence from the Ministry of National Defence, class A for 0.25 to under 2 kg flown within sight, class B from 2 kg, beyond line of sight or for pre-programmed flight. Most flights also need a permit for each mission, requested at least 7 days ahead. The operator holds the registration, licence and permits. General information as of December 2026, not legal advice.",
            vi: 'Tại Việt Nam, drone thuộc phạm vi Luật Phòng không nhân dân và Nghị định 288/2025/NĐ-CP. Từ ngày 1/7/2026, mọi drone phải đăng ký với cơ quan công an. Người điều khiển drone từ 0,25 kg trở lên cần giấy phép của Bộ Quốc phòng, hạng A cho drone từ 0,25 kg đến dưới 2 kg bay trong tầm nhìn, hạng B cho drone từ 2 kg, bay ngoài tầm nhìn hoặc bay theo chương trình định sẵn. Hầu hết chuyến bay còn cần giấy phép bay cho từng nhiệm vụ, nộp trước ít nhất 7 ngày. Người vận hành là người đứng tên đăng ký, giấy phép người điều khiển và giấy phép bay. Đây là thông tin chung tại thời điểm tháng 12/2026, không phải tư vấn pháp lý.' } },
  /* Jobs patrol and defense. research-vn-regulation.md section 8 and
     research-vn-inspection-security-defense.md section D */
  jobPermits: { level: 'info', jobs: ['patrol', 'defense'], src: [S.droneLaw, S.decree288Gazette, S.roadLaw],
    title: { en: 'Permits for security and defence work', vi: 'Giấy phép cho công việc an ninh và quốc phòng' },
    text: { en: 'Security and defence work follows the customer’s own permits and rules. Drone flights in Vietnam need police registration, a pilot licence for drones of 0.25 kg or more, and usually a permit for each mission requested at least 7 days ahead, most often from the Ministry of National Defence. Drones built for defence or police use follow separate rules set by the defence and police ministries. Driverless vehicles on public roads need an operating licence. General information as of December 2026, not legal advice.',
            vi: 'Công việc an ninh và quốc phòng tuân theo giấy phép và quy định riêng của khách hàng. Tại Việt Nam, drone phải đăng ký với công an, người điều khiển drone từ 0,25 kg trở lên cần giấy phép, và hầu hết chuyến bay cần giấy phép bay cho từng nhiệm vụ, nộp trước ít nhất 7 ngày, thường do Bộ Quốc phòng cấp. Phương tiện bay chuyên dùng cho quốc phòng, an ninh theo quy định riêng của Bộ Quốc phòng và Bộ Công an. Xe tự hành trên đường công cộng cần giấy phép hoạt động. Đây là thông tin chung tại thời điểm tháng 12/2026, không phải tư vấn pháp lý.' } },
  /* R23, satellite messaging cannot carry imagery */
  satellite: { level: 'block', src: [S.rockblock, S.certus],
    title: { en: 'Satellite messaging cannot send images', vi: 'Nhắn tin vệ tinh không gửi được hình ảnh' },
    text: { en: 'Satellite messaging carries short messages only, at most 340 bytes each on Iridium SBD, and even Iridium Certus 9770 sends at most 22 kbps. Add an IP link, mesh radio or mobile modem for video and images.',
            vi: 'Nhắn tin vệ tinh chỉ mang tin ngắn, tối đa 340 byte mỗi tin với Iridium SBD, và ngay cả Iridium Certus 9770 cũng chỉ gửi tối đa 22 kbps. Hãy thêm đường truyền IP, radio mesh hoặc modem di động cho video và hình ảnh.' } },
  /* Fathom-X range, 200 m slim and 300 m standard */
  tetherRange: { level: 'block', src: [S.fathom],
    title: { en: 'Tether longer than its data link reaches', vi: 'Cáp dài hơn tầm truyền dữ liệu' },
    text: { en: 'The {tether} carries the Fathom-X data link up to {range} m, and {length} m is selected. Choose {range} m or less.',
            vi: '{tether} truyền dữ liệu Fathom-X tới {range} m, trong khi đã chọn {length} m. Hãy chọn {range} m trở xuống.' },
    extraSlim: { en: ' The standard tether reaches 300 m.', vi: ' Cáp tiêu chuẩn có tầm tới 300 m.' } },
  /* Worked example C3, DVL power-on surge over the tether */
  dvlSurge: { level: 'info', src: [S.dvlPower, S.dvl],
    title: { en: 'The DVL runs from the vehicle battery', vi: 'DVL lấy điện từ pin của robot' },
    text: { en: 'The DVL A50 draws about 4 W on average but up to 35 W at power-on. The thin pairs in the tether cannot deliver that surge over a long run, so the DVL is powered from the vehicle battery.',
            vi: 'DVL A50 tiêu thụ khoảng 4 W trung bình nhưng lên tới 35 W lúc khởi động. Các cặp dây nhỏ trong cáp không cấp nổi mức tăng vọt này trên quãng dài, nên DVL được cấp điện từ pin của robot.' } },
  /* Worked example C1, 6S pack above the Jetson baseboard input */
  regulator: { level: 'info', src: [S.jetsonBoard, S.x650, S.x650Motor],
    title: { en: 'Voltage regulator for the computer', vi: 'Bộ hạ áp cho máy tính' },
    text: { en: 'The 650 class flies on a 6S pack, about 22.2 V, above the 7 to 21 V input of the Jetson baseboard. The build adds a regulator (UBEC) for the computer. Its mass is not published, so it is not counted.',
            vi: 'Loại 650 dùng pin 6S, khoảng 22,2 V, cao hơn điện áp vào 7 đến 21 V của bo mạch Jetson. Cấu hình sẽ thêm bộ hạ áp (UBEC) cho máy tính. Khối lượng bộ hạ áp chưa được công bố nên chưa được tính.' } },
  /* Ground and underwater builds with another body than the reference machine */
  partsChanged: { level: 'info', src: [S.tb4Features, S.jackal, S.bluerov2],
    title: { en: 'Robot parts differ from the reference machine', vi: 'Bộ phận robot khác máy tham khảo' },
    text: { en: 'The payload guide comes from the reference machine of the platform. With another chassis, frame, motors, wheels or thrusters, an engineer works out the payload again for your quote.',
            vi: 'Mức tải tham khảo lấy từ máy tham khảo của nền tảng. Khi dùng khung gầm, khung, động cơ, bánh xe hoặc động cơ đẩy khác, kỹ sư sẽ tính lại tải trọng trong báo giá.' } },
  /* An accelerator that plugs only into some computers (a HAT, an M.2 slot) */
  accelHost: { level: 'warn',
    title: { en: 'The {part} does not fit this computer', vi: '{part} không lắp được vào máy tính này' },
    text: { en: 'It fits {hosts}. Choose one of them in the onboard computer step, or an engineer finds another way to connect it.',
            vi: 'Thiết bị lắp được vào {hosts}. Hãy chọn một trong số đó ở bước máy tính trên robot, hoặc kỹ sư sẽ tìm cách kết nối khác.' } },
  /* Company status, see the platforms page */
  underwaterPilot: { level: 'info', src: ['platforms.html#underwater'],
    title: { en: 'Underwater line, in development', vi: 'Dòng robot dưới nước đang được phát triển' },
    text: { en: 'We build these with pilot partners. Your build sheet starts that conversation.',
            vi: 'Chúng tôi chế tạo cùng các đối tác thí điểm. Bảng cấu hình của bạn là bước mở đầu cho cuộc trao đổi đó.' } },
  /* R17, seawater care */
  seawater: { level: 'info', src: [S.rovRinse, S.corrosion],
    title: { en: 'Rinse after seawater dives', vi: 'Rửa sạch sau khi lặn trong nước biển' },
    text: { en: 'After each dive in seawater, rinse the vehicle and flush the thrusters with fresh water. For submersion of several weeks, use Tef-Gel on mixed metals and zinc anodes.',
            vi: 'Sau mỗi lần lặn trong nước biển, hãy rửa robot và xả sạch chân vịt bằng nước ngọt. Nếu ngâm dưới nước nhiều tuần, hãy bôi Tef-Gel ở chỗ tiếp xúc giữa các kim loại khác nhau và dùng anode kẽm.' } },
  /* U-R3, spool above 50 m */
  reel: { level: 'info', src: [S.tetherGuide],
    title: { en: 'Tether reel suggested', vi: 'Nên dùng tang cuốn cáp' },
    text: { en: 'A reel is suggested for tethers longer than 50 m. Add one in step 6.',
            vi: 'Nên dùng tang cuốn cho cáp dài hơn 50 m. Hãy thêm ở bước 6.' } },
  /* X4, localization without GNSS needs a camera or LiDAR */
  navAir: { level: 'warn', src: [S.vioDrone, S.canopyGnss],
    title: { en: 'No camera or LiDAR for navigation', vi: 'Chưa có camera hoặc LiDAR để định vị' },
    text: { en: 'Mapping and localization without GPS need at least one depth camera or LiDAR. Satellite position is unreliable under canopy and indoors.',
            vi: 'Lập bản đồ và định vị không cần GPS đòi hỏi ít nhất một camera chiều sâu hoặc LiDAR. Định vị vệ tinh không đáng tin cậy dưới tán cây và trong nhà.' } },
  /* X1 and R8, no radio or GNSS below the surface */
  navWater: { level: 'warn', src: [S.underwaterLinks, S.underwaterGps],
    title: { en: 'No underwater navigation sensor', vi: 'Chưa có cảm biến định vị dưới nước' },
    text: { en: 'Underwater navigation needs a DVL, an imaging sonar or acoustic positioning. Radio and GNSS do not reach below the surface.',
            vi: 'Định vị dưới nước cần DVL, sonar tạo ảnh hoặc định vị âm học. Sóng vô tuyến và GNSS không xuống được dưới mặt nước.' } }
};

/* Every option shows a real photo. Options without a maker photo take theirs from builder-photos.mjs. */
for (const o of [...PLATFORMS, ...HOUSINGS, ...TETHERS, ...ITEMS]) {
  if (!o.img && PHOTOS[o.id]) Object.assign(o, PHOTOS[o.id]);
}
