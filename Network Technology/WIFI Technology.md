#### We have two types of WIFI architectures 
![[Pasted image 20261205151120.png]]

###### infrastructure mode
there is an **access point** that controls the WIFI network *access point looks like switch* and we connect it to our switches 
###### ad-hoc mode
there is no center control

## Standards

![[Pasted image 20261205152711.png]]
## Antenna
1. omni antenna
	![[Pasted image 20261205154839.png]]
2. directional antenna
	![[Pasted image 20261205154905.png]]

## WIFI Security
##### WEB
##### WPA personal
##### WPA enterprise
##### WPA 2 personal
**encryption used:**
1. AES
2. TKIP
##### WPA 2 enterprise



### Information
If we have multiple access points we will configure them all in one way using **WLC (wireless LAN controller)**
###### How it works
1. you connect WLC with your switches
2. connect **LWP (Light Weight Access Points)** that works as normal APs with switch
3. connect this switch with WLC
![[Pasted image 20261205152548.png]]

- **SSID:** name of the network
- **you can make the WIFI non broadcast:** no one can see you must write it to connect to it and the *network name is case sensitive*
- to improve high availability and connect our AP with two cables we use **LAG link aggregation 802.3ad**
- change channel for every AP so it does not overlap with other AP frequencies
