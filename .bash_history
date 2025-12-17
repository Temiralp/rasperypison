curl -sL https://install.raspap.com | bash
sudo reboot
sudo systemctl status dnsmasq
sudo systemctl status hostapd
sudo systemctl stop raspapd.service
sudo systemctl stop hostapd dnsmasq
sudo ip link set wlan0 down
sudo rm -f /etc/wpa_supplicant/wpa_supplicant.conf
sudo systemctl start raspapd.service
sudo systemctl status hostapd
sudo nano /etc/raspap/networking/defaults.json
journalctl -u raspapd.service -n 100 --no-pager
sudo systemctl status wpa_supplicant
journalctl -u wpa_supplicant -n 50 --no-pager
sudo systemctl stop hostapd
sudo ip link set wlan0 down
sudo ip link set wlan0 up
sudo rfkill unblock wifi
sudo ip link set wlan0 up
sudo rfkill unblock wifi
sudo ip link set wlan0 down
sudo ip link set wlan0 up
sudo systemctl restart raspapd.service
sudo systemctl restart hostapd
sudo systemctl restart raspapd.service
sudo systemctl restart hostapd
sudo systemctl status hostapd
/etc/wpa_supplicant/wpa_supplicant.conf
sudo /etc/wpa_supplicant/wpa_supplicant.conf
sudo reboot
sudo nano /etc/systemd/system/hostapd.service
sudo nano /usr/lib/systemd/system/hostapd.service
sudo systemctl daemon-reload
sudo reboot
sudo raspi-config
sudo systemctl status hostapd
sudo systemctl status lighttpd
sudo systemctl status dnsmasq
iwconfig wlan0
ip a
iwconfig
sudo systemctl status hostapd
sudo systemctl status dnsmasq
sudo ip link set wlan0 up
rfkill list all
sudo rfkill unblock wifi
sudo rfkill unblock all
sudo ip link set wlan0 up
ip a | grep wlan0
sudo systemctl unmask hostapd
sudo systemctl enable hostapd
cat /etc/dnsmasq.d/090_wlan0.conf
cat /etc/hostapd/hostapd.conf
sudo systemctl start hostapd
sudo systemctl start dnsmasq
sudo systemctl status hostapd
sudo systemctl status dnsmasq
sudo rm -rf /etc/raspap
sudo rm -rf /var/www/html
sudo systemctl stop hostapd
sudo systemctl stop dnsmasq
sudo systemctl disable hostapd
sudo systemctl disable dnsmasq
sudo systemctl unmask hostapd
sudo rm -f /etc/hostapd/hostapd.conf
sudo rm -f /etc/dnsmasq.conf
sudo rm -rf /etc/dnsmasq.d/*
sudo rm -f /etc/dhcpcd.conf
sudo cp /etc/dhcpcd.conf.orig /etc/dhcpcd.conf 2>/dev/null ||
sudo apt remove --purge hostapd dnsmasq lighttpd php-cgi -y
sudo apt autoremove -y
sudo apt clean
sudo systemctl restart networking
sudo systemctl restart dhcpcd
sudo systemctl restart networking
sudo rfkill unblock all
sudo ip link set wlan0 down
sudo ip link set wlan0 up
sudo reboot
sudo journalctl -u hostapd -n 100 --no-pager
sudo journalctl -u dnsmasq -n 100 --no-pager | grep -i dhcp
sudo journalctl -u dnsmasq --since "20:14:00" --no-pager
ip a show wlan0
cat /etc/dnsmasq.conf | grep -v "^#" | grep -v "^$"
cat /etc/dnsmasq.d/090_wlan0.conf
ls -la /etc/dnsmasq.d/
cat /etc/dnsmasq.d/*.conf
sudo nano /etc/dnsmasq.d/090_wlan0.conf
sudo systemctl restart dnsmasq
sudo tail -f /var/log/dnsmasq.log
sudo systemctl status hostapd
ip a show wlan0
sudo iw dev wlan0 info
cat /etc/hostapd/hostapd.conf
sudo systemctl stop hostapd
sudo nano /etc/hostapd/hostapd.conf
sudo systemctl restart hostapd
lsmod | grep brcm
dmesg | grep -i firmware
sudo nano /etc/hostapd/hostapd.conf
sudo systemctl stop hostapd
sudo hostapd -dd /etc/hostapd/hostapd.conf
lsmod | grep brcm
dmesg | grep -i firmware
cat /usr/lib/systemd/system/hostapd.service
sudo nano /etc/default/hostapd
sudo systemctl daemon-reload
sudo systemctl start hostapd
sudo systemctl status hostapd
sudo systemctl status unblock-wifi.service
sudo systemctl restart dnsmasq
sudo systemctl status dnsmasq
sudo nano /etc/dnsmasq.d/090_wlan0.conf
sudo systemctl restart dnsmasq
sudo rfkill unblock all
sudo ip link set wlan0 up
sudo systemctl start hostapd
sudo systemctl status hostapd
sudo reboot
sudo tail -f /var/log/dnsmasq.log
sudo journalctl -u hostapd -f
sudo systemctl status wpa_supplicant
ip a show wlan0
sudo cat /etc/wpa_supplicant/wpa_supplicant.conf
iwconfig
ip route
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
sudo tailscale ip -4
sudo tailscale up
sudo tailscale ip -4
ssh pi@100.64.1.x
# IP'ni kontrol et
sudo tailscale ip -4
sudo reboot
sudo nano /usr/local/bin/wifi-debug.sh
sudo chmod +x /usr/local/bin/wifi-debug.sh
sudo nano /etc/systemd/system/wifi-debug.service
sudo reboot
cat /var/log/wifi-debug.log
sudo systemctl status wifi-debug.service
ls -la /var/log/ | grep wifi
sudo systemctl enable wifi-debug.service
ls -la /usr/local/bin/wifi-debug.sh
sudo chmod +x /usr/local/bin/wifi-debug.sh
sudo systemctl enable wifi-debug.service
sudo /usr/local/bin/wifi-debug.sh
cat /var/log/wifi-debug.log
sudo reboot
cat /var/log/wifi-debug.log
sudo nano /usr/local/bin/create-uap0.sh
sudo chmod +x /usr/local/bin/create-uap0.sh
sudo nano /etc/systemd/system/create-uap0.service
[Unit]
Description=Create uap0 Virtual Interface
After=sys-subsystem-net-devices-wlan0.device
Wants=sys-subsystem-net-devices-wlan0.device
Before=hostapd.service
[Service]
Type=oneshot
ExecStart=/usr/local/bin/create-uap0.sh
RemainAfterExit=yes
[Install]
WantedBy=multi-user.target
sudo nano /usr/local/bin/wlan0-client-connect.sh
sudo chmod +x /usr/local/bin/wlan0-client-connect.sh
sudo nano /etc/systemd/system/wlan0-client-connect.service
# Enable
sudo systemctl daemon-reload
sudo systemctl enable create-uap0.service
sudo systemctl enable wlan0-client-connect.service
# wpa_supplicant'ı disable et (çakışma olmasın)
sudo systemctl disable wpa_supplicant.service
# Reboot
sudo reboot
git -v
git init
git add --all
git commit -m "initial commit"
git config --global user.email "rtemir1881@gmail.com"
git config --global user.name "Temiralp"
git add --all
git commit -m "initial commit"
git push origin main
git remote add origin https://github.com/Kut-Teknoloji/pi.git
git push -u origin main
git push origin main
ssh-keygen -t ed25519 -C "pi_kullanici_adi@raspberrypi"
rm /home/pi/.ssh/yes
ssh-keygen -t ed25519 -C "pi_kullanici_adi@raspberrypi"
cat ~/.ssh/id_ed25519.pub
node --version
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
node -v
node --version
sudo apt install nodejs -y
node --version
npm --version
mkdir -p ~/restoran-printer
cd ~/restoran-printer
npm init -y
npm install mqtt
nano mqtt-test.js
npm list mqtt,
npm list mqtt
node mqtt-test.js
cd ~/restoran-printer
nano mqtt-test.js
node mqtt-test.js
cd ~/restoran-printer
nano printer-service.js
chmod +x printer-service.js
sudo nano /etc/systemd/system/restoran-printer.service
sudo systemctl daemon-reload
sudo systemctl enable restoran-printer.service
sudo systemctl start restoran-printer.service
sudo systemctl status restoran-printer.service
sudo journalctl -u restoran-printer.service -f
sudo reboot
