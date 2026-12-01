const images = [
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3",
  "https://ebhubaneswar.com/wp-content/uploads/2026/06/OUTR-Bhubaneswar.jpeg",
  "https://www.outr.ac.in/public/uploads/g9_1.png"
];

const notices = [
  "Welcome to MCA Department, OUTR!",
  "Admissions are open for new students.",
  "Check the latest examination schedule.",
  "Stay updated with department activities."
];

let imageIndex = 0;
let noticeIndex = 0;

function changeBackground() {
  const home = document.getElementById("home");
  if (!home) return;
  home.style.backgroundImage = `url("${images[imageIndex]}")`;
  imageIndex = (imageIndex + 1) % images.length;
}

function changeNotice() {
  const notice = document.getElementById("notice");
  if (!notice) return;
  notice.textContent = notices[noticeIndex];
  noticeIndex = (noticeIndex + 1) % notices.length;
}

changeBackground();
changeNotice();
window.setInterval(changeBackground, 4000);
window.setInterval(changeNotice, 6000);
