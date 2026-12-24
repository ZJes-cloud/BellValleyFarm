using System;
using System.IO;
using System.Text;
using System.Reflection;
using System.Net;
using System.Security.Cryptography;
using System.Globalization;

internal static class Updater
{
    internal const string Repo = "https://github.com/ZJes-cloud/BellValleyFarm";
    internal const string Asset = "BellValleySetup.exe";
    internal static readonly Version Current = Assembly.GetExecutingAssembly().GetName().Version;
    internal static string Number(Version version) { return version.ToString(3); }
    internal static string Hex(byte[] bytes) { return BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant(); }
    internal sealed class Package {
        internal Version Version;
        internal int Length;
        internal string Digest;
    }
    internal static Package Read(string text) {
        string[] f=text.Trim().Split('|');
        if(f.Length!=5 || f[0]!="BellValleyFarm") throw new InvalidDataException("更新清单无效");
        string data=String.Join("|",f,0,4);
        using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("public.xml")))
        using(var rsa=new RSACryptoServiceProvider(new CspParameters(24))){
            rsa.PersistKeyInCsp=false;
            rsa.FromXmlString(reader.ReadToEnd());
            if(!rsa.VerifyData(Encoding.ASCII.GetBytes(data), CryptoConfig.MapNameToOID("SHA256"),Convert.FromBase64String(f[4])))
                throw new InvalidDataException("更新签名无效，已停止下载。");
        }
        Version v=new Version(f[1]+".0");
        int size=int.Parse(f[2],CultureInfo.InvariantCulture);
        if(Number(v)!=f[1] || size<1000 || size>134217728 || f[3].Length!=64)throw new InvalidDataException("无效版本信息。");
        return new Package{Version=v,Length=size,Digest=f[3]};
    }
    internal static byte[] Get(string url,int limit) {
        ServicePointManager.SecurityProtocol=(SecurityProtocolType)3072;
        for(int i=0;i<6;i++){
            var uri=new Uri(url);
            if(uri.Scheme!="https"||!uri.IsDefaultPort||!(uri.Host=="github.com"||uri.Host.EndsWith(".githubusercontent.com",StringComparison.OrdinalIgnoreCase)))
                throw new InvalidDataException("下载地址不受信任。");
            var request=(HttpWebRequest)WebRequest.Create(uri);
            request.UserAgent="BellValleyFarm/"+Number(Current);
            request.Timeout=25000; request.ReadWriteTimeout=30000;request.AllowAutoRedirect=false;
            using(var response=(HttpWebResponse)request.GetResponse()){
                if((int)response.StatusCode>=300 && (int)response.StatusCode<400){
                    url=new Uri(uri,response.Headers["Location"]).AbsoluteUri;continue;
                }
                if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>limit)throw new InvalidDataException("更新文件大小异常。");
                using(var src=response.GetResponseStream())
                using(var memory=new MemoryStream()){
                    byte[] buf=new byte[32768]; int n;
                    while((n=src.Read(buf,0,buf.Length))>0){
                        if(memory.Length+n>limit)throw new InvalidDataException("更新文件超出上限。");
                        memory.Write(buf,0,n);
                    }
                    return memory.ToArray();
                }
            }
        }
        throw new IOException("下载跳转异常。");
    }
    internal static Package Latest() {
        return Read(Encoding.ASCII.GetString(Get(Repo+"/releases/latest/download/update.txt",4096)));
    }
    internal static void Verify(Package p,byte[] bytes) {
        using(var hash=SHA256.Create()){
            if(bytes.Length!=p.Length||Hex(hash.ComputeHash(bytes))!=p.Digest)
                throw new InvalidDataException("下载文件不完整或校验不匹配。保留原版本。");
        }
    }
    internal static byte[] Download(Package p) {
        byte[] bytes=Get(Repo+"/releases/download/v"+Number(p.Version)+"/"+Asset,p.Length);
        Verify(p,bytes);return bytes;
    }
}
