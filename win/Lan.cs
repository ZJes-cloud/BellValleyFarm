using System;
using System.IO;
using System.Collections.Generic;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

// Discovery is a hint only. The farm service still resolves the ID and authorizes all actions.
internal sealed class FarmLan : IDisposable {
    const int Port=42763;
    const string Prefix="BellValley/1/";
    // Older clients ignore this prefix instead of showing an idle farm as online.
    const string Away="BellValley/0/";
    static readonly IPAddress Group=IPAddress.Parse("239.255.73.63");
    readonly string token=Guid.NewGuid().ToString("N");
    readonly TcpListener loop=new TcpListener(IPAddress.Loopback,0);
    readonly Dictionary<string,long> peers=new Dictionary<string,long>();
    readonly HashSet<string> offline=new HashSet<string>();
    readonly string preference;
    bool enabled;
    internal bool Enabled { get {lock(gate)return enabled;} }
    internal bool Playing { get {lock(gate)return self!=""&&clock.ElapsedMilliseconds<expires;} }
    internal bool SetEnabled(bool on){
        lock(gate){
            if(!on){enabled=false;Stop();}
            string tmp=preference+"."+Guid.NewGuid().ToString("N");
            try{
                Directory.CreateDirectory(Path.GetDirectoryName(preference));
                File.WriteAllText(tmp,on?"on":"off");
                if(File.Exists(preference))File.Replace(tmp,preference,null);
                else File.Move(tmp,preference);
                enabled=on;
                return true;
            }catch(IOException){return false;}
            catch(UnauthorizedAccessException){return false;}
            finally{try{File.Delete(tmp);}catch{}}
        }
    }
    readonly object gate=new object();
    readonly System.Diagnostics.Stopwatch clock=System.Diagnostics.Stopwatch.StartNew();
    volatile bool closed;
    long expires,sendAt,checkAt;
    string self="",error="";
    UdpClient udp;
    List<UnicastIPAddressInformation> nets=new List<UnicastIPAddressInformation>();
    internal string Fragment { get; private set; }
    internal FarmLan(string folder){
        preference=Path.Combine(folder,"lan-choice.txt");
        enabled=!File.Exists(preference)||File.ReadAllText(preference)=="on";
        loop.Start(4);
        Fragment=":"+((IPEndPoint)loop.LocalEndpoint).Port+":"+token;
        new Thread(Listen){IsBackground=true}.Start();
        new Thread(Discovery){IsBackground=true}.Start();
    }
    public void Dispose(){
        closed=true;
        loop.Stop();
        lock(gate)Stop();
    }
    void Stop(){
        if(udp!=null)udp.Close();
        udp=null;peers.Clear();offline.Clear();nets.Clear();error="";checkAt=sendAt=0;
    }
    static bool Private(byte[] b){
        return b[0]==10 || b[0]==172&&b[1]>=16&&b[1]<=31 || b[0]==192&&b[1]==168;
    }
    bool Local(IPAddress address){
        var b=address.GetAddressBytes();
        foreach(var n in nets){
            var a=n.Address.GetAddressBytes();var mask=n.IPv4Mask.GetAddressBytes();
            int i=0;while(i<4&&(b[i]&mask[i])==(a[i]&mask[i]))i++;
            if(i==4)return true;
        }
        return false;
    }
    void Join(){
        var available=new List<UnicastIPAddressInformation>();
        foreach(var adapter in NetworkInterface.GetAllNetworkInterfaces()){
            if(adapter.OperationalStatus!=OperationalStatus.Up||!adapter.SupportsMulticast||
               (adapter.NetworkInterfaceType!=NetworkInterfaceType.Ethernet&&adapter.NetworkInterfaceType!=NetworkInterfaceType.Wireless80211))continue;
            foreach(var addr in adapter.GetIPProperties().UnicastAddresses)
                if(addr.Address.AddressFamily==AddressFamily.InterNetwork&&Private(addr.Address.GetAddressBytes())&&addr.IPv4Mask!=null)available.Add(addr);
        }
        if(udp!=null&&available.Count==nets.Count&&available.TrueForAll(a=>nets.Exists(b=>b.Address.Equals(a.Address)&&b.IPv4Mask.Equals(a.IPv4Mask))))return;
        Stop();
        nets=available;
        if(nets.Count==0){error="network";return;}
        udp=new UdpClient(AddressFamily.InterNetwork);
        udp.ExclusiveAddressUse=false;
        udp.Client.SetSocketOption(SocketOptionLevel.Socket,SocketOptionName.ReuseAddress,true);
        udp.Client.Bind(new IPEndPoint(IPAddress.Any,Port));
        udp.Client.SetSocketOption(SocketOptionLevel.IP,SocketOptionName.MulticastTimeToLive,1);
        nets.RemoveAll(n=>{try{udp.JoinMulticastGroup(Group,n.Address);return false;}catch(SocketException){return true;}});
        if(nets.Count==0)throw new SocketException();
    }
    void Step(long now){
        if(!enabled||self==""){if(udp!=null||error!="")Stop();return;}
        if(now>=checkAt){
            Join();checkAt=now+5000;
        }
        if(udp==null)return;
        if(now>=sendAt){
            var data=Encoding.ASCII.GetBytes((now<expires?Prefix:Away)+self);
            foreach(var n in nets){
                udp.Client.SetSocketOption(SocketOptionLevel.IP,SocketOptionName.MulticastInterface,n.Address.GetAddressBytes());
                udp.Send(data,data.Length,new IPEndPoint(Group,Port));
            }
            sendAt=now+3000;
        }
        for(int i=0;i<32&&udp.Available>0;i++){
            IPEndPoint ep=null;
            var data=udp.Receive(ref ep);
            if(data.Length!=Prefix.Length+9||ep.Port!=Port||!Local(ep.Address))continue;
            var msg=Encoding.ASCII.GetString(data);
            bool idle=msg.StartsWith(Away,StringComparison.Ordinal);
            if(!idle&&!msg.StartsWith(Prefix,StringComparison.Ordinal))continue;
            string id=msg.Substring(Prefix.Length);
            if(id!=self&&Regex.IsMatch(id,"^[1-9][0-9]{8}$")&&(peers.Count<64||peers.ContainsKey(id))){
                peers[id]=now;
                if(idle)offline.Add(id);else offline.Remove(id);
            }
        }
        foreach(var id in new List<string>(peers.Keys))if(now-peers[id]>12000){peers.Remove(id);offline.Remove(id);}
    }
    void Discovery(){
        while(!closed){
            lock(gate){
                if(closed)return;
                try{Step(clock.ElapsedMilliseconds);}
                catch{Stop();error="socket";checkAt=clock.ElapsedMilliseconds+6000;}
            }
            Thread.Sleep(200);
        }
    }
    void Listen(){
        while(!closed){
            try{
                using(var c=loop.AcceptTcpClient()){
                    c.ReceiveTimeout=1300;c.SendTimeout=1300;
                    using(var s=c.GetStream())Request(s);
                }
            }catch(Exception){if(!closed)Thread.Sleep(40);}
        }
    }
    void Request(NetworkStream s){
        var buf=new byte[8192];int len=0;
        while(len<buf.Length){
            int n=s.Read(buf,len,buf.Length-len);if(n==0)return;len+=n;
            if(Encoding.ASCII.GetString(buf,0,len).Contains("\r\n\r\n"))break;
        }
        string head=Encoding.ASCII.GetString(buf,0,len);
        if(!head.Contains("\r\n\r\n"))return;
        var lines=head.Substring(0,head.IndexOf("\r\n\r\n",StringComparison.Ordinal)).Split(new[]{"\r\n"},StringSplitOptions.None);
        var headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        for(int i=1;i<lines.Length;i++){
            int j=lines[i].IndexOf(':');if(j<1)return;
            headers.Add(lines[i].Substring(0,j),lines[i].Substring(j+1).Trim());
        }
        if(headers["Host"]!=loop.LocalEndpoint.ToString()||headers["Origin"]!="null")return;
        string body="{}";
        if(lines[0]!="OPTIONS /presence HTTP/1.1"){
            if(lines[0]!="POST /presence HTTP/1.1"||headers["X-Valley"]!=token)return;
            string action=headers["X-Farm"];
            if(!Regex.IsMatch(action,@"\A(?:off|on|status|clear|(?:away:|hidden:)?[1-9][0-9]{8})\z"))return;
            lock(gate){
                if(closed)return;
                bool saved=true;
                if(action=="off"||action=="on")saved=SetEnabled(action=="on");
                else if(action=="clear"){self="";Stop();}
                else if(action.StartsWith("away:")){
                    if(self==action.Substring(5)){expires=0;sendAt=0;}
                }else if(action!="status"){
                    bool hidden=action.StartsWith("hidden:");
                    var id=hidden?action.Substring(7):action;
                    if(self!=id){Stop();self=id;}
                    if(clock.ElapsedMilliseconds>=expires)sendAt=0;
                    expires=clock.ElapsedMilliseconds+(hidden?75000:11000);
                }
                var list=new List<string>(peers.Keys);list.Sort();
                body="{\"error\":\""+(saved?error:"save")+"\",\"enabled\":"+(enabled?"true":"false")+
                    ",\"offline\":"+Ids(list.FindAll(offline.Contains))+",\"ids\":"+Ids(list)+"}";
            }
        }
        byte[] response=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: null\r\nAccess-Control-Allow-Methods: POST\r\nAccess-Control-Allow-Headers: X-Valley, X-Farm\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Max-Age: 300\r\nConnection: close\r\nContent-Length: "+body.Length+"\r\n\r\n"+body);
        s.Write(response,0,response.Length);
    }
    static string Ids(List<string> list){
        return list.Count==0?"[]":"[\""+string.Join("\",\"",list.ToArray())+"\"]";
    }
}
