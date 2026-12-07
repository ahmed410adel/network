
# Routing

```Routing-Configs
sh ip rout (show routing table)

int f0/0
ip add <ip> <mac>
no sh

STATIC ----------
ip route <ip of network i want to go to> <mask of it> <ip of interface connected to it> (adding network manualy)

DEFAULT GATEWAY ----------
ip route 0.0.0.0 0.0.0.0 <next hop ip/interface name> <floating(cost)>


RIP ----------
router rip
version 2
network <distribute this network ip>

EIGRP ----------
router eigrp <ASN> (use ASN to only deal with the networks that have same asn)
network <distribute this network ip> <mask by reverse called wildcard>
no auto-summary
sh ip eigrp topology
sh ip eigrp neighbors

int f0/0
ip hold-time eigrp <asn> <time in second>

key chain <folder name>
key 1
key-string <password> (you must added on both routers)
int f0/0
ip authentication mode eigrp <asn> md5
ip authentication key-chain eigrp <asn> <folder name>

OSPF ----------
router ospf <id>
network <distribute this network ip> <mask by reverse called wildcard> area <num>
sh ip ospf database
router-id <id>

router ospf <id>
redistibute eigrp <asn> subnets (allow classless - understand mac)
router eigrp <asn>
redistibute ospf <id> metric <bandwidth> <relaiability> <bandwidth> <mtu> 

(ABR) to creat virtual link
area <needed area> virtual-link <id of needed area>
(on switch want to connect)
area <needed area> virtual-link <id of ABR>
ip ospf priority <larger> (make router DR)
ip ospf hello-interval <number>
ip ospf dead-interval <number>

ip ospf authentication 
ip ospf authentication key <key:ahmad>
ip ospf authentication messgae-digest

default-information originate allways

area 5 stub (stop LSA 5)
area 5 nssa (NSSA)

BGP ----------
router bgp <asn>
neighbor <adjacent router ip> remote-as <asn>
sh ip bgp
sh run | sec bgp

```

### Routing Technique
##### Static
write configuration to every network i want to connect on all routers
##### Default Gateway
route every thing to the next router. You can not control how packets are routed or chose the path
##### RIP
- `V1` work broadcast and `V2` work multicast
- max hop 16 *(distribute up to 16 network)*
- interval time 30 sec *(every 30 seconds the protocol alter the whole table even if no network changed)*
- RIP is classful *(do not understand mask)*
##### OSPF (Open Shortest Path First)
- called **link state** which is have no max hop and no interval time *every router builds the full topology and computes its own best paths*
- internal routing protocol
- after deploying this protocol LSDB link state database it is database synchronized with all routers
- updates sent **full mesh** every router sent updates by himself to another router
- after updates only **Designated Router** send full mesh messages. there is also **Backup DR** and every area have DR
- area 0 is backbone area and other is standard area
- best practice to isolate area by physical place so if another network engineer disrupt a router my whole area could collapse
- id priority by loopback then larger interface IP
- **area border router** is the router that connect two areas
- router that has OSPF and other routing protocol called **ASBR autonomous system boundary router**
- **redistribution** allow OSPF to see other protocol and vise versa and this feature apply on ASBR
- **virtual link** allow connect multi areas without connecting directly with ABR
- hello 10 second and dead interval 40 second
- LSA message 
	1. `router id`
	2. `who is DR`
	3. `network summary between area`
	4. `who is ASBR`
	5. `ASBR summary`
##### EIGRP
- called **distance vector** have max hop and interval time *I only know what my neighbors tell me (distance + direction)*
- internal routing protocol
- have feature called **split horizon** which is do not alter the whole table every interval time just update it with real updates *this feature updated after IGRP and RIP*
##### BGP
- external routing protocol
- **internal BGP** is all my network on same ASN
- **external BGP** connect different ASN
- public ASN `65512 - 65535` and private ASN `1 - 65511` now its 32 bit


#### Information
- router used to connect different networks (subnets)
- **metric:** is the lowest path (cost) to the needed network
- routers register 4 equal cost paths and load balance over them and can be added up to 32 equal cost paths
- `destination host unreachable` is the IP you ping is not in the routing table while `Request time out` is the other router do not allow me to access it
- **administrative distance:** constant number for every protocol and the routers register the lowest number
- **floating** is add the cost manually to let this path chosen every time for routing
- **summarization** is allow subnets to be different and do not see each other but because they are same in the first octet the router can deal with them as one network. **By giving the subnets all subnets one IP and one mask so when i want to broadcast message it will use this IP and mac to broadcast**
	How it done ?
	`10.0.0.0/19`
	`10.0.32.0/19`
	`10.0.64.0/19`
	summarization --> IP `10.0.0.0` mask `255.255.128.0`
- routers every time sends hello to each other to make sure they are alive. So hello sent in LAN every 5 seconds `* 5 for hold time` and in WAN every 60 second `* 3 for hold time`
- **hold time** is the time that take the router to consider his neighbor dead

MPLS - VXLAN --> VLAN to layer 3


---
## DHCP

``` DHCP-Configs
ip dhcp pool <pool name>
network <ip range 10.0.0.0> <mask 255.255.255.0>
default-router <router ip>
dns-server <dns ip>

do sh ip dhcp binding (binding table information)
do sh ip dhcp pool (pool information)
do sh ip dhcp conflicts (show conflicts informations)
ip dhcp excluded-address <from ip> <to ip>

int g0/1
ip helper-address <ip router that have dhcp pool> (relay agent)

int g0/0.1 (sub interface)
encapsulatio dot1q <vlan name> (chose vlan that this sub interface will support)
ip address <ip> <mask>




(on switch)
ip dhcp snooping
int f0/0
ip dhcp snooping trust
no ip dhcp snooping information (allow discover messages)
```

server UDP 67
client UDB 68

###### What if the devices obtain IP automatically and there is no DHCP what will be the IP of devices ?
169.254.000.000/16 using **APIPA (Auto Private IP Addressing)**
###### How can we give two ranges of IPs to two VLANs if we have one port ?
by creating sub interface and create multi pools and give IPs for every VLAN but make sure to make the switch trunk this technology called **router on stick**

#### How the Protocol works
**DORA**
1. DHCP Discover *---- client*
2. DHCP Offer *---- server*
3. DHCP Request *---- client*
4. DHCP Acknowledgment *---- server*

#### DHCP Snooping
#### Information
- ARP are send in this protocol to store the device MAC and give this device same IP every time
- **Lease duration** every 24 hours the DHCP server ping this device if it did not replies it will make this IP available to other devices
- We have to exclude IPs from being given to devices
- **Relay Agent** is a way to centralize DHCP on router that allow other devices in other router to take IP from certain router

#### DHCP attacks
1. DHCP snooping

---

## ACL

``` ACL-Configs
access-list 3 deny <ip> (block from moving to this network)
access-list 3 permit any
int g0/0
ip access-group 3 <in(deny from inside)/out(deny from outside)>

access-list 120 deny tcp host <src ip> host <dst ip> eq 80
access-list 120 permit ip any any
ip access-group 120 in


ip access-list extended <name>
deny icmp host <src ip> host <dst ip>
permit ip any any
int g0/0
ip access-group <name>

so sh access-list
```

| Feature            | Standard ACL           | Extended ACL                                   |
| ------------------ | ---------------------- | ---------------------------------------------- |
| Filters based on   | Source IP address only | Source IP, destination IP, protocol, and ports |
| Traffic control    | Less specific          | More specific                                  |
| Protocol filtering | No                     | Yes (TCP, UDP, ICMP, etc.)                     |
| Port filtering     | No                     | Yes (80, 443, 22, etc.)                        |
| Numbered range     | 1–99, 1300–1999        | 100–199, 2000–2699                             |
| Placement          | Close to destination   | Close to source                                |

#### Information
- ACL allow by default
- ACL works in router so it applies if the device try to go outside the network
- priority by low number in ACL
- **Standard ACL:** Filters only by source IP.
- **Extended ACL:** Filters by source, destination, protocol, and ports.
- Standard ACLs are generally placed close to the destination.
- Extended ACLs are generally placed close to the source.
- Every ACL has an implicit `deny any` at the end.

---

## NAT

``` NAT-Configs
(PAT)
int g0/0 (internal interface)
ip nat inside 
int g0/1 (external interface)
ip nat outside
access-list 7 permit 10.0.0.0 0.0.0.255
ip nat inside source list 7 int g0/1 overload (all nat inside IPs make sure they are in ACL 7 and route them to int g0/1 one by one)

(SNAT)
ip nat inside source static 10.0.0.4 100.0.0.1

(DNAT)
access-list 7 permit 10.0.0.0 0.0.0.255
ip nat pool <name> <ip range from> <ip range to> netmask <mask>
ip nat inside source list 7 pool <name>


sh ip nat int
sh ip nat translation 
```

#### NAT types
###### PAT
port address translation: all devices go over internet with only one IP
###### Static NAT
map external traffic to go to internal server using NAT that has different IP address from the whole network
###### Dynamic NAT
get number of public IPs and the router allow go external as long as we have public IPs

##### Private IPs
1. `A    10.0.0.0       10.255.255.255`
2. `B    172.16.0.0     172.31.255.255`
3. `C    192.168.0.0    192.168.255.255`

---

## FHRP (First Hop Redundancy Protocol)

```FHRP-Configs
standby <0-255 v1 0-4096 v2> ip <router ip>
standby preempt (enable preemption: time before IPP takes the lead and be standby)

(SWITCH)


```

#### Information
- protocol that make router backup for other
- HSRP (cisco) and VRRP (open standard) protocols for backup
- GLBP protocol for load balancing
- you must give the backup router same configuration
- the lower priority is main then larger IP become the main and the other will be backup

---

## Routing Attacks
- Route Poisoning