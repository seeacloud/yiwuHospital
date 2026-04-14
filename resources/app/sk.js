// JScript source code

var HID = require('node-hid')
const sm3 = require('sm3');


var  GETVERSION = 0x01;
var  GETID = 0x02;
var  GETVEREX = 0x05;
var  CAL_TEA = 0x08;
var  SET_TEAKEY = 0x09;
var  READBYTE = 0x10;
var  WRITEBYTE = 0x11;
var  YTREADBUF = 0x12;
var  YTWRITEBUF = 0x13;
var  MYRESET = 0x20;
var  YTREBOOT = 0x24;
var  SET_ECC_PARA = 0x30;
var  GET_ECC_PARA = 0x31;
var  SET_ECC_KEY = 0x32;
var  GET_ECC_KEY = 0x33;
var  MYENC = 0x34;
var  MYDEC = 0X35;
var  SET_PIN = 0X36;
var  GEN_KEYPAIR = 0x37;
var  YTVERIFY = 0x52;
var  GET_CHIPID = 0x53;

//errcode 
var FAILEDGENKEYPAIR = -21;
var FAILENC = -22;
var FAILDEC = -23;
var FAILPINPWD = -24;
var USBStatusFail = -50;  
var ERR_SET_REPORT=-94;
var ERR_GET_REPORT=-93;

var MAX_LEN = 2031;

var SM2_ADDBYTE = 97;//
var MAX_ENCLEN = 128; //
var MAX_DECLEN = (MAX_ENCLEN + SM2_ADDBYTE); //
var SM2_USENAME_LEN = 80;// 

var ECC_MAXLEN = 32;
var PIN_LEN = 16;

var MAX_TRANSE_LEN = 21;
var SM2_MAX_TRANSE_LEN=255;

var ID_LEN=16;


class Sk
{
    SoftKey() {
        //connection object
        Sk.connection=null;

    }

    GetLastError()
    {
        return this.lasterror;
    }

StrEnc(InString, Key)
{
        var n;var m;
        var nlen;

        var b=Buffer.from(InString);
        var zero_buf = Buffer.from([0]);
        b = Buffer.concat([b,zero_buf]);
        nlen=b.length;
        if( b.length < 8)
        {
            nlen= 8;
        }

        var outb=Buffer.alloc(nlen);
        var inb=Buffer.alloc(nlen);
        b.copy(inb);//�������8����Ჹ0��������Ҫ�����ڲ�0
        b.copy(outb);

        
        for(n=0;n<=(nlen-8);n=n+8)
        {
            var tmpoutb = this.sub_EnCode(inb,n,Key);
            for(m=0;m<8;m++)
            {
                outb[m+n]=tmpoutb[m];
            }
        }
        
        return outb.toString('hex');
}



StrDec( InString,  Key)//
{
    var n,m;
    var inb=new Buffer(InString, 'hex');
    var outb=Buffer.alloc(inb.length );
    inb.copy(outb);

    for( n = 0; n<=inb.length - 8 ;n=n+ 8)
    {
        var tmpoutb =this.sub_DeCode(inb,n,Key);
        for(m=0;m<8;m++)
        {
            outb[m+n]=tmpoutb[m];
        }
    }

    return  outb.toString();
}

EnCode(inb,Key)
{
    this.sub_EnCode(inb,0,Key);
}

sub_EnCode(inb,pos,Key ) 
{
        var cnDelta, y, z, a, b, c, d;
        var outb=new Uint8Array(8);
        var n, i, nlen;
        var sum;
        var temp, temp_1;
        
        var buf = new Array(16);
        var temp_string;
        
        cnDelta = 2654435769;
        sum = 0;

        nlen = Key.length ;
        i = 0;
        for (n = 1; n <= nlen; n = n + 2)
        {
            temp_string= Key.substring(n-1, n-1+2);
            buf[i] = this.HexToInt(temp_string);
            i = i + 1;
        }
        a = 0; b = 0; c = 0; d = 0;
        for (n = 0; n <= 3; n++)
        {
            a = (buf[n] << (n * 8)) | a; 
            b = (buf[n + 4] << (n * 8)) | b;
            c = (buf[n + 4 + 4] << (n * 8)) | c;
            d = (buf[n + 4 + 4 + 4] << (n * 8)) | d;
        }
       
        y = 0;
        z = 0;
        for (n = 0; n <= 3; n++)
        {
            y = (inb[n + pos] << (n * 8)) | y;
            z = (inb[n + 4 + pos]<< (n * 8)) | z;
        }

        n = 32;

        while (n > 0)
        {
            sum = cnDelta + sum;

            temp = (z << 4) & 0xFFFFFFFF; 
          
            temp = (temp + a) & 0xFFFFFFFF; 
            temp_1 = (z + sum) & 0xFFFFFFFF;  
            temp = (temp ^ temp_1) & 0xFFFFFFFF; 
            temp_1 = (z >>>5) & 0xFFFFFFFF;  
            temp_1 = (temp_1 + b) & 0xFFFFFFFF;  
            temp = (temp ^ temp_1) & 0xFFFFFFFF;  
            temp = (temp + y) & 0xFFFFFFFF; 
            y = temp & 0xFFFFFFFF; 
           // y += ((z << 4) + a) ^ (z + sum) ^ ((z >> 5) + b);

            temp = (y << 4) & 0xFFFFFFFF;
            temp = (temp + c) & 0xFFFFFFFF;
            temp_1 = (y + sum) & 0xFFFFFFFF;
            temp = (temp ^ temp_1) & 0xFFFFFFFF;
            temp_1 = (y >>> 5) & 0xFFFFFFFF;
            temp_1 = (temp_1 + d) & 0xFFFFFFFF;
            temp = (temp ^ temp_1) & 0xFFFFFFFF;
            temp = (z + temp) & 0xFFFFFFFF;
            z = temp & 0xFFFFFFFF;
          //  z += ((y << 4) + c) ^ (y + sum) ^ ((y >> 5) + d);
          
            n = n - 1;

        }
         
        for (n = 0; n <= 3; n++)
        {
            outb[n] = ((y >>> (n * 8)) & 255);
            outb[n + 4] = ((z >>> (n * 8)) & 255);
        }
        return outb;

} 

DeCode()
{
    sub_DeCode(inb,0,Key );
}

 sub_DeCode(inb,pos,Key ) 
{
        var cnDelta, y, z, a, b, c, d;
        var outb=new Uint8Array(8);
        var n, i, nlen;
        var sum;
        var temp, temp_1;
        
        var buf = new Array(16);
        var temp_string;

        cnDelta = 2654435769;
        sum = 3337565984;

        nlen = Key.length ;
        i = 0;
        for (n = 1; n <= nlen; n = n + 2)
        {
            temp_string= Key.substring(n-1, n-1+2);
            buf[i] = this.HexToInt(temp_string);
            i = i + 1;
        }
        a = 0; b = 0; c = 0; d = 0;
        for (n = 0; n <= 3; n++)
        {
            a = (buf[n] << (n * 8)) | a; 
            b = (buf[n + 4] << (n * 8)) | b;
            c = (buf[n + 4 + 4] << (n * 8)) | c;
            d = (buf[n + 4 + 4 + 4] << (n * 8)) | d;
        }
       
        y = 0;
        z = 0;
        for (n = 0; n <= 3; n++)
        {
            y = (inb[n + pos] << (n * 8)) | y;
            z = (inb[n + 4 + pos]<< (n * 8)) | z;
        }

        n = 32;

        while (n > 0)
        {
            
             temp = (y << 4) & 0xFFFFFFFF;
            temp = (temp + c) & 0xFFFFFFFF;
            temp_1 = (y + sum) & 0xFFFFFFFF;
            temp = (temp ^ temp_1) & 0xFFFFFFFF;
            temp_1 = (y >>> 5) & 0xFFFFFFFF;
            temp_1 = (temp_1 + d) & 0xFFFFFFFF;
            temp = (temp ^ temp_1) & 0xFFFFFFFF;
            temp = (z - temp) & 0xFFFFFFFF;
            z = temp & 0xFFFFFFFF;
          //  z += ((y << 4) + c) ^ (y + sum) ^ ((y >> 5) + d);

            temp = (z << 4) & 0xFFFFFFFF; 
            temp = (temp + a) & 0xFFFFFFFF; 
            temp_1 = (z + sum) & 0xFFFFFFFF;  
            temp = (temp ^ temp_1) & 0xFFFFFFFF; 
            temp_1 = (z >>>5) & 0xFFFFFFFF;  
            temp_1 = (temp_1 + b) & 0xFFFFFFFF;  
            temp = (temp ^ temp_1) & 0xFFFFFFFF;  
            temp = ( y -temp) & 0xFFFFFFFF; 
            y = temp & 0xFFFFFFFF; 
           // y += ((z << 4) + a) ^ (z + sum) ^ ((z >> 5) + b);

           
          
            sum = sum-cnDelta;
            n = n - 1;

        }
         
        for (n = 0; n <= 3; n++)
        {
            outb[n] = ((y >>> (n * 8)) & 255);
            outb[n + 4] = ((z >>> (n * 8)) & 255);
        }
        return outb;

} 

    MacthUKeyID(mDevices)
    {
        if ((mDevices.vendorId == Sk.VID && mDevices.productId == Sk.PID) ||
        (mDevices.vendorId == Sk.VID_NEW && mDevices.productId == Sk.PID_NEW) ||
        (mDevices.vendorId == Sk.VID_NEW_2 && mDevices.productId == Sk.PID_NEW_2))
        {
            return true;
        }
        return false
    }

 /////////////////////
AddZero( InKey)
{
    var nlen;
    var n;
    nlen =InKey.length;
    for(n=nlen;n<=7;n++)
    {
        InKey = "0" + InKey;
    }
    return  InKey;
}

myconvert( HKey,  LKey)
{
    HKey = this.AddZero(HKey);
    LKey = this.AddZero(LKey);
    var out_data=new Uint8Array(8)
    var n;
    for(n=0;n<=3;n++)
    {
        out_data[n] = this.HexToInt(HKey.substring(  n * 2, n * 2+2));
    }
    for(n=0;n<=3;n++)
    {
        out_data[n + 4] = this.HexToInt(LKey.substring( n * 2, n * 2+2));
    }
    return out_data;
}   

////bin2hex  & hex2bin     
   ByteArrayToHexString(Inb,len)
   {
        var outstring= "";
        for (var n = 0 ;n<= len - 1;n++)
        {
            outstring= outstring+this.myhex(Inb[n]) ;
        }
        return outstring;
   }
     
HexStringToByteArray(InString)
    {
         var nlen;
         var retutn_len;
         var n,i;
         var b;
         var temp;
         nlen = InString.length;
         if (nlen < 16) retutn_len = 16;
         retutn_len = nlen / 2;
         b = new Uint8Array(retutn_len);
         i = 0;
         for(n=0;n<nlen;n=n+2)
         {
             temp = InString.substring( n, n+2);
             b[i] = this.HexToInt(temp);
             i = i + 1;
          }
          return b;
     }
 ////////    


//decimal to hex && hex2dec	
   myhex(value) {
    if (value < 16)
      return '0' + value.toString(16);
    return value.toString(16);
    };

	
    HexToInt( s)
    {
        var hexch ="0123456789ABCDEF";
        var i, j;
        var r, n, k;
        var ch;
        s=s.toUpperCase();

        k = 1; r = 0;
        for (i = s.length; i > 0; i--)
        {
            ch = s.substring(i - 1,  i-1+1);
            n = 0;
            for (j = 0; j < 16; j++)
            {
                if (ch == hexch.substring(j, j+1) )
                {
                    n = j;
                }
            }
            r += (n * k);
            k *= 16;
        }
        return r;
    };
////////////////

 /////////////// send cmd only ,no carry data  
   SendNoWithData(CmdFlag) {
        var array_in = new Uint8Array(MAX_TRANSE_LEN) ; 
        this.SendWithData( CmdFlag,array_in);
        return this.lasterror;
 };
 ///////////////////////////
/*SendWithDataNoErr(CmdFlag,array_in,KeyPath) {
       
    this.lasterror=0;
    var featureReport = [2, 0];

    featureReport[1] = CmdFlag;
 
    for (var i = 1; i < array_in.length; i++) {
        featureReport[i + 1] =array_in[i];
    }
    if(KeyPath==null)
    {
        this.lasterror= -92;
        return array_out;
    }
    this.connection = new  HID.HID(KeyPath)
    if(this.connection==null)
    {
        this.lasterror= -92;
        return array_out;
    }
    var Outlen=this.connection.sendFeatureReport( featureReport); 
    if(Outlen<2) {this.connection.close();this.lasterror= ERR_SET_REPORT;return undefined;}
    var array_out=this.connection.getFeatureReport(1,SM2_MAX_TRANSE_LEN) ;
    this.connection.close();
    if(array_out.length<1){this.lasterror=ERR_GET_REPORT; return undefined;}

    return array_out;

}*/
 ///////////send cmd and data
 SendWithDataNoErr(CmdFlag,array_in,KeyPath) {
       
    this.lasterror=0;
    var featureReport = [2]
    for(var n=1;n<=SM2_MAX_TRANSE_LEN+1;n++)
    {
        featureReport[n] = 0;
    }

    featureReport[1] = CmdFlag;
 
    for (var i = 1; i < array_in.length; i++) {
        featureReport[i + 1] =array_in[i];
    }
    if(KeyPath==null)
    {
        this.lasterror= -92;
        return array_out;
    }
    this.connection = new  HID.HID(KeyPath)
    if(this.connection==null)
    {
        this.lasterror= -92;
        return array_out;
    }
    var Outlen=this.connection.sendFeatureReport( featureReport); 
    if(Outlen<2) {this.connection.close();this.lasterror= ERR_SET_REPORT;return undefined;}
    var array_out=this.connection.getFeatureReport(1,510) ;
    this.connection.close();
    if(array_out.length<1){this.lasterror=ERR_GET_REPORT; return undefined;}

    return array_out;

}

 SendWithData(CmdFlag,array_in,KeyPath) {
       
    var array_out=this.SendWithDataNoErr(CmdFlag,array_in,KeyPath);

    if( array_out[0] != 0)
    {
        this.lasterror= array_out[0] - 256;
    }
    else
    {
        this.lasterror=0;
    }

    return array_out;

}
 ///////////////
 GetOneByteDataFromUsbKey(cmd,KeyPath)
   {
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var array_out;
    array_out= this.SendWithDataNoErr( cmd,array_in,KeyPath);
    if(this.lasterror)return undefined;
    return array_out[0];
   }
////////
   
FindPort(start) {
    this.lasterror=0;
    var KeyPath="";
    var count=0;
    var devices = HID.devices()
    devices.forEach(mDevice=>{  
        if (this.MacthUKeyID(mDevice))
        {
           if(count==start)
           {
             KeyPath=mDevice.path;
               return KeyPath;
           }
            count++; 
        }
    });
    if(KeyPath!="")
    {
        this.lasterror=0;
    }
    else{
    this.lasterror=-92;
    }
    return KeyPath;
}

////////////////////////////////////////////////////////////////////////////////////

NT_GetIDVersionEx(KeyPath)
{
    return this.GetOneByteDataFromUsbKey(5,KeyPath);
};

NT_GetIDVersion(KeyPath)
{
    return this.GetOneByteDataFromUsbKey(1,KeyPath);  
};
 /////

GetID(KeyPath)
{
    var IDInfo= {
        ID_1 : "",
        ID_2:"",
      };
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var array_out;
    var t1=new Buffer.alloc(4);
    var t2=new Buffer.alloc(4);
    array_out= this.SendWithDataNoErr( 2,array_in,KeyPath);
    if(this.lasterror!=0){return ""}
    t1[0] = array_out[0] ; t1[1] = array_out[1] ; t1[2] = array_out[2] ; t1[3] = array_out[3];
    t2[0] = array_out[4] ; t2[1] = array_out[5] ; t2[2] = array_out[6] ; t2[3] = array_out[7];
    IDInfo.ID_1=t1.toString('hex');
    IDInfo.ID_2 =t2.toString('hex');
    return IDInfo;
}
 	
GetChipID(KeyPath)
{
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var array_out;

    var OutChipID = "";var outb=new Uint8Array(ID_LEN) ;

    array_out= this.SendWithDataNoErr( GET_CHIPID,array_in,KeyPath);
    if(this.lasterror!=0){return ""}
    if (array_out[0] != 0x20) 
    {
        this.lasterror= USBStatusFail;
        return OutChipID;
    }
  
    outb = array_out.slice(1,ID_LEN+1);
   

    OutChipID = this.ByteArrayToHexString(outb, 16);
    OutChipID=OutChipID.toUpperCase();
    return OutChipID;
    
};
 ////////	
 	
/////
FindPort_2( start,in_data,  verf_data )
{
    var n;
    var count=0;
    var out_data=0;
    for(n=0;n<256;n++)
    {
        var KeyPath=this.FindPort(n);
        if (this.lasterror != 0 ) return null;
        out_data = this.sWriteEx(in_data,KeyPath);
        if (this.lasterror != 0 ) return null;
        if (out_data == verf_data ){ 
            if(start==count)return KeyPath;
            count++;
        }
    }
    return null;
};


 SetWritePassword( W_HKey,  W_LKey,  new_HKey,  new_LKey,KeyPath)
 {
     var address;
     var ary1=this.myconvert(W_HKey, W_LKey);
     var ary2=this.myconvert(new_HKey, new_LKey);
     address = 504;

     this.lasterror = this.Sub_WriteByte(ary2, address, 8, ary1,0,KeyPath);

     return this.lasterror;
 }

 SetReadPassword( W_HKey,  W_LKey,  new_HKey,  new_LKey,KeyPath)
 {
     var address;
     var ary1=this.myconvert(W_HKey, W_LKey);
     var ary2=this.myconvert(new_HKey, new_LKey);
     address = 496;

     this.lasterror = this.Sub_WriteByte(ary2, address, 8, ary1,0,KeyPath);

     return this.lasterror;
 }

NT_SetCal(cmd, indata,  IsHi,  pos,KeyPath )
 {
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var n;
    array_in[1] = IsHi;
    for(n=0;n <8;n++)
    {
        array_in[2 + n] = indata[n + pos];
    }
      
    var array_out=this.SendWithData( cmd,array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0)
    {
        this.lasterror= -82;
    }
    return this.lasterror;
 }

 Sub_SetCal( cmd,Key,KeyPath)
 {
     var KeyBuf=this.HexStringToByteArray(Key);
     this.lasterror = this.NT_SetCal(cmd,KeyBuf, 0, 8,KeyPath);
     if ( this.lasterror != 0) return  this.lasterror;
     return this.NT_SetCal(cmd,KeyBuf, 1, 0,KeyPath);

 }

 SetCal_2( Key,KeyPath)
 {
    return this.Sub_SetCal(SET_TEAKEY,Key,KeyPath);
 }

 SetCal_New(Key,KeyPath)
 {
    return this.Sub_SetCal(13,Key,KeyPath);
 }

 Sub_EncString(cmd, InString,  KeyPath)
 {
        var n;var m;
        var nlen;

        var b=Buffer.from(InString);
        var zero_buf = Buffer.from([0]);
        b = Buffer.concat([b,zero_buf]);
        nlen=b.length;
        if( b.length < 8)
        {
            nlen = 8;
        }

        var outb=Buffer.alloc(nlen);
        var inb=Buffer.alloc(nlen);
        b.copy(inb);//�������8����Ჹ0��������Ҫ�����ڲ�0
        b.copy(outb);


         for(n=0;n<=(nlen-8);n=n+8)
         {
             var tmpoutb = this.NT_Cal(cmd,inb, n,KeyPath);
             for(m=0;m<8;m++)
             {
                 outb[m+n]=tmpoutb[m];
             }
             if (this.lasterror != 0) '';
         }
        
         return outb.toString('hex');
 }

EncString( InString,KeyPath)
{
        return this.Sub_EncString(8,InString,KeyPath)
}

EncString_New( InString,KeyPath)
{
        return this.Sub_EncString(12,InString,KeyPath)
}

NT_Cal(cmd, InBuf ,  pos,KeyPath)
{
    var n;
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var outbuf= new Uint8Array(8);
    for(n=1;n<=8;n++)
    {
        array_in[n] = InBuf[n - 1+ pos];
    }
    var array_out=this.SendWithDataNoErr(cmd, array_in,KeyPath);
    if(this.lasterror!=0)return undefined;
    for(n=0;n <8;n++)
    {
        outbuf[n + pos] = array_out[n];
    }
    if( array_out[8] != 0x55)
    {
        this.lasterror= -20;
    }
    return outbuf;
}

Cal(Inbuf,KeyPath)
{
  return this.NT_Cal(8,Inbuf,0,KeyPath);
}

Cal_New(Inbuf,KeyPath)
{
  return this.NT_Cal(12,Inbuf,0,KeyPath);
}

 SimpleCalData(cmd,in_data,KeyPath)
{   
    var t1;
    var t2;
    var t3;
    var t4;
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    array_in[1]=(in_data & 255);
    array_in[2]=((in_data >> 8) & 255);
    array_in[3] = ((in_data >> 16) & 255);
    array_in[4] = ((in_data >> 24) & 255);
    
    var array_out;
    array_out= this.SendWithDataNoErr( cmd,array_in,KeyPath);
    if(this.lasterror!=0){return 0}
    t1 = array_out[0];
    t2 = array_out[1];
    t3 = array_out[2];
    t4 = array_out[3];

    return t1 | (t2 << 8) | (t3 << 16) | (t4 << 24);
}

sWriteEx( in_data ,KeyPath)
{
    return this.SimpleCalData(0x03,in_data,KeyPath);
}

sWrite_2Ex( in_data ,KeyPath)
{
    return this.SimpleCalData(0x04,in_data,KeyPath);
}

 /////////////////////
 Sub_WriteByte( indata,address,nlen,password,pos,KeyPath)
 {  
     var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
     var addr_l;
     var addr_h;
     var n;
     if ((address + nlen - 1) > (MAX_LEN + 17) || (address < 0)) return -81;
     addr_h = (address >> 8) * 2;
     addr_l = address & 255;
 
     array_in[1] = addr_h;
     array_in[2] = addr_l;
     array_in[3] = nlen;
 
     for (n = 0; n <= 7; n++)
     {
         array_in[4 + n] = password[n];
     }
     for (n = 0; n < nlen; n++)
     {
         array_in[12 + n] = indata[n + pos];
     }
     
     var array_out=this.SendWithDataNoErr(0x13, array_in,KeyPath);
     if(this.lasterror!=0)return this.lasterror;
     if (array_out[0] != 0)
     {
        this.lasterror= -82;
     }
     return this.lasterror;
 }
 //////////////
   
Sub_ReadByte(address,  nlen, password,KeyPath)
{
    var outData = new Uint8Array(nlen );
    var array_out;
    var ret;
    if( nlen > MAX_TRANSE_LEN )
    {
        this.lasterror=ERR_OVER_SEC_MAX_LEN;
        return outData;
        }
    if( (address + nlen > MAX_LEN) )
    {
        this.lasterror==ERR_OVER_SEC_MAX_LEN;
        return outData;
        }

    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var  addr_l;
    var  addr_h;
    var n;

    addr_h = (address >> 8) * 2;
    addr_l = address & 255;

    array_in[1] = addr_h;
    array_in[2] = addr_l;
    array_in[3] = nlen;
    
    
    for( n = 0 ;n<= 7;n++)
    {
        array_in[4 + n] = password[n];
    }

    array_out=this.SendWithDataNoErr(0x12, array_in,KeyPath);
    if(this.lasterror!=0)return undefined;
    if (array_out[0] != 0)
    {
        this.lasterror= -82;return outData;
    }
    for( n = 0 ;n<(nlen);n++)
    {
        outData[n] = array_out[n + 1];
    }
    return outData;

        
}

/////////////////////////////
YWriteEx( indata,   address,  nlen,  HKey,  LKey,KeyPath )
{
    var ret = 0;
    var n, trashLen = 16;
   
    if ((address + nlen - 1 > MAX_LEN) || (address < 0)) return -81;

    trashLen = trashLen - 8;
    
    var password=this.myconvert(HKey, LKey);
    var tmplen;
    var pos=0;
   while(nlen>0)
    {
        if(nlen>trashLen)
            tmplen=trashLen;
        else
           tmplen=nlen;
        this.lasterror = this.Sub_WriteByte(indata, address + pos, tmplen, password,  pos,KeyPath);
        if (this.lasterror != 0) {  return this.lasterror; }
        nlen=nlen-trashLen;
        pos=pos+trashLen;
    }
   
   
    return this.lasterror;
}

///////////////////////////////
YWriteString(InString,Address , HKey,  LKey,KeyPath)
{
    var Buf=Buffer.from(InString);
     this.YWriteEx(Buf,Address,Buf.length,HKey,LKey,KeyPath); 
     if(this.lasterror<0)return this.lasterror;
     return Buf.length;
}

///////////////  
YReadEx(address,  nlen,  HKey,  LKey,KeyPath )
{  
    var ret = 0;
    var password = new Uint8Array(8 );
    var n, trashLen = 16;
    var OutData=Buffer.alloc(0);
    var tmp_OutData;

    if ((address + nlen - 1 > MAX_LEN) || (address < 0)) return (-81);

    password=this.myconvert(HKey, LKey);
    var tmplen;
    var pos=0;
    while(nlen>0)
    {
        if(nlen>trashLen)
            tmplen=trashLen;
        else
           tmplen=nlen;
        tmp_OutData = this.Sub_ReadByte(address + pos, tmplen, password,KeyPath);
        if (this.lasterror != 0) { return OutData; }
        OutData = Buffer.concat([OutData,tmp_OutData]);
        nlen=nlen-trashLen;
        pos=pos+trashLen;
    }
    
    
    return OutData;

}
//////////////

YReadString( Address,  nlen, HKey,  LKey,KeyPath)
{
    var outData=this.YReadEx(Address,  nlen,  HKey,  LKey ,KeyPath);

    return outData.toString();
        
}

  ///////////////////////////////////////////////////// other api  
NT_ReSet(KeyPath)
{
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var array_out=this.SendWithDataNoErr(MYRESET,array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0)
    {
        this.lasterror= -82;
    }
    return this.lasterror;
}


ReSet( KeyPath )
{
    this.lasterror = this.NT_ReSet(KeyPath);
    return this.lasterror;
}

y_setcal(indata, password, KeyPath)
{
    var n;
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    
    array_in[1] = 0;
    array_in[2] = 0;
    array_in[3] = 8;
    for (n = 0; n <= 7; n++)
    {
        array_in[4 + n] = password[n];
    }
    for (n = 0; n < 8; n++)
    {
        array_in[12 + n] = indata[n];
    }
    var array_out=this.SendWithDataNoErr(6, array_in,KeyPath);
    if(this.lasterror)return this.lasterror;
     if (array_out[0] != 0)
     {
        this.lasterror= -82;
     }
     return this.lasterror;
}

 SetCal( HKey,  LKey,  new_HKey, new_LKey,  KeyPath)
{
    var ary1=this.myconvert(HKey, LKey);
    var ary2=this.myconvert(new_HKey, new_LKey);

    this.lasterror = this.y_setcal(ary2, ary1, KeyPath);

    return this.lasterror;
}

NT_SetID(InBuf,  KeyPath)
{
    var n;
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    for (n = 1; n <= 8; n++)
    {
        array_in[n] = InBuf[n - 2];
    }
     var array_out=this.SendWithDataNoErr(7, array_in,KeyPath);
     if(this.lasterror!=0)return this.lasterror;
     if (array_out[0] != 0)
     {
        this.lasterror= -82;
     }
     return this.lasterror;
}

SetID( Seed, KeyPath)
{
    var KeyBuf=this.HexStringToByteArray(Seed);
   
    return this.NT_SetID(KeyBuf, KeyPath);
}

GetProduceDate( KeyPath)
{
    var n;
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var OutProduceDate=Buffer.alloc(8);
    var array_out=this.SendWithDataNoErr(15, array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    for (n = 0; n < 8; n++)
    {
        OutProduceDate[n] = array_out[n];
    }
    return OutProduceDate.toString('hex');
}

SetHidOnly( IsHidOnly, KeyPath)
{
    return this.NT_SetHidOnly(IsHidOnly, KeyPath);
}
NT_SetHidOnly( IsHidOnly, KeyPath)
{
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    
    if (IsHidOnly) array_in[1] = 0; else array_in[1] = 0xff;
    var array_out=this.SendWithDataNoErr(0x55, array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0)
    {
        return -82;
    }
    return 0;
}

SetUReadOnly(KeyPath)
{
    return  this.NT_SetUReadOnly(KeyPath);
}
NT_SetUReadOnly(KeyPath)
{
    var array_in = new Uint8Array(MAX_TRANSE_LEN) ;
    var array_out=this.SendWithDataNoErr(0x56, array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0)
    {
        return -82;
    }
    return 0;
}

NT_Set_SM2_KeyPair(PriKey, PubKeyX, PubKeyY, sm2_UerName, KeyPath)
{
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var n = 0; 

    
    for (n = 0; n < ECC_MAXLEN; n++)
    {
        array_in[1 + n + ECC_MAXLEN * 0] = PriKey[n];
        array_in[1 + n + ECC_MAXLEN * 1] = PubKeyX[n];
        array_in[1 + n + ECC_MAXLEN * 2] = PubKeyY[n];
    }
    for (n = 0; n < SM2_USENAME_LEN; n++)
    {
        array_in[1 + n + ECC_MAXLEN * 3] = sm2_UerName[n];
    }

    var array_out=this.SendWithDataNoErr(0x32, array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0x20) this.lasterror= USBStatusFail;

    return this.lasterror;
}

NT_GenKeyPair(KeyPath)
{
    var KEYPAIR={
        PriKey:null,
        PubKeyX:null,
        PubKeyY:null,
    };
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var n = 0; 

    var array_out=this.SendWithDataNoErr(GEN_KEYPAIR, array_in,KeyPath);
    if(this.lasterror!=0)return undefined; 
    if (array_out[0] != 0x20)
    {

        this.lasterror= FAILEDGENKEYPAIR;return undefined;

    }
    KEYPAIR.PriKey=array_out.slice(1,1 + ECC_MAXLEN );
    KEYPAIR.PubKeyX=array_out.slice(1 + ECC_MAXLEN,ECC_MAXLEN*2+1);
    KEYPAIR.PubKeyY=array_out.slice(1 + ECC_MAXLEN*2,ECC_MAXLEN*3+1);
    return KEYPAIR;
}



NT_Get_SM2_PubKey( KeyPath)
{
    var SM2_PubKeyInfo={
        KGx:null,
        KGy:null,
        sm2_UerName:null,
    }
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var n = 0;  

    var array_out=this.SendWithDataNoErr(0x33, array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0x20) 
    {
        this.lasterror= USBStatusFail;return this.lasterror;
    }

    
        SM2_PubKeyInfo.KGx = array_out.slice(1  ,1 + ECC_MAXLEN * 1);
        SM2_PubKeyInfo.KGy = array_out.slice(1 + ECC_MAXLEN * 1 ,1 + ECC_MAXLEN * 2);
   
        SM2_PubKeyInfo.sm2_UerName = array_out.slice(1 + ECC_MAXLEN * 2 ,1 + ECC_MAXLEN * 2 +SM2_USENAME_LEN);
    

    return SM2_PubKeyInfo;
}

NT_Set_Pin(old_pin, new_pin, KeyPath)
{

    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var n = 0;  

    var b_oldpin  =Buffer.from(old_pin);
    var b_newpin  =Buffer.from(new_pin);
    for (n = 0; n < PIN_LEN; n++)
    {
        array_in[1 + PIN_LEN * 0 + n] = b_oldpin[n];
        array_in[1 + PIN_LEN * 1 + n] = b_newpin[n];
    }

    var array_out=this.SendWithDataNoErr(SET_PIN, array_in,KeyPath);
    if(this.lasterror!=0)return this.lasterror;
    if (array_out[0] != 0x20) 
    {
        this.lasterror= USBStatusFail;return this.lasterror;
    }
    if (array_out[1] != 0x20) 
    {
        this.lasterror= FAILPINPWD;
    }
    return this.lasterror;
}


NT_SM2_Enc( inbuf,  inlen, KeyPath)
{
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var outbuf=new Uint8Array(inlen + SM2_ADDBYTE);
    var n = 0;  

    array_in[1] = inlen;
    for (n = 0; n < inlen; n++)
    {
        array_in[2 + n] = inbuf[n];
    }
    var array_out=this.SendWithDataNoErr(MYENC, array_in,KeyPath);
    if(this.lasterror!=0)
    {
        return outbuf;
    }
    if (array_out[0] != 0x20) 
    {
        this.lasterror= USBStatusFail;
        return outbuf;
    }
    if (array_out[1] == 0) 
    {
        this.lasterror= FAILENC;
        return outbuf;
    }

    for (n = 0; n < (inlen + SM2_ADDBYTE); n++)
    {
        outbuf[n] = array_out[2 + n];
    }

    return outbuf;
}

NT_SM2_Dec( inbuf, inlen, pin, KeyPath)
{

    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var outbuf=new Uint8Array(inlen - SM2_ADDBYTE);
    var n = 0;  

    var b_pin =Buffer.from(pin);
    for (n = 0; n < PIN_LEN; n++)
    {
        array_in[1 + PIN_LEN * 0 + n] = b_pin[n];
    }
    array_in[1 + PIN_LEN] = inlen;
    for (n = 0; n < inlen; n++)
    {
        array_in[1 + PIN_LEN + 1 + n] = inbuf[n];
    }
    var array_out=this.SendWithDataNoErr(MYDEC, array_in,KeyPath);
    if(this.lasterror!=0)
    {
        return outbuf;
    }
    if (array_out[2] != 0x20)
    {
        this.lasterror= FAILPINPWD; return outbuf;
    } 
    if (array_out[1] == 0) 
    {
        this.lasterror= FAILENC; return outbuf;
    }
    if (array_out[0] != 0x20) 
    {
        this.lasterror= USBStatusFail; return outbuf;
    }
    for (n = 0; n < (inlen - SM2_ADDBYTE); n++)
    {
        outbuf[n] = array_out[3 + n];
    }

    return outbuf;
}

sub_NT_Sign(cmd, inbuf, pin, KeyPath)
{
    var outbuf = new Uint8Array(ECC_MAXLEN*2) ;
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var n = 0;  

    var b_pin =Buffer.from(pin);
    for (n = 0; n < PIN_LEN; n++)
    {
        array_in[1 + PIN_LEN * 0 + n] = b_pin[n];
    }
    for (n = 0; n < 32; n++)
    {
        array_in[1 + PIN_LEN + n] = inbuf[n];
    }
    var array_out=this.SendWithDataNoErr(cmd, array_in,KeyPath);
    if(this.lasterror!=0)
    {
        return outbuf;
    }
    if (array_out[1] != 0x20) 
    {
        this.lasterror=FAILPINPWD;
        return outbuf;
    }
    if (array_out[0] != 0x20) 
    {
        this.lasterror= USBStatusFail;
        return outbuf;
    }
    for (n = 0; n < ECC_MAXLEN*2; n++)
    {
        outbuf[n] = array_out[2 + n];
    }

    return outbuf;
}

NT_Sign( inbuf,  pin, KeyPath)
{
    return this.sub_NT_Sign(0x51, inbuf,pin,KeyPath);
}

NT_Sign_2( inbuf,  pin, KeyPath)
{

    return this.sub_NT_Sign(0x53, inbuf,pin,KeyPath);
}

NT_Verfiy( inbuf,  InSignBuf,  KeyPath)
{
    var array_in = new Uint8Array(SM2_MAX_TRANSE_LEN) ;
    var n = 0;  

    for (n = 0; n < ECC_MAXLEN; n++)
    {
        array_in[1 + n] = inbuf[n];
    }
    for (n = 0; n < ECC_MAXLEN*2; n++)
    {
        array_in[1 + ECC_MAXLEN + n] = InSignBuf[n];
    }
    var array_out=this.SendWithDataNoErr(YTVERIFY, array_in,KeyPath);
    if(this.lasterror!=0)return false;
    var outbiao = (array_out[1] != 0);
    if (array_out[0] != 0x20) 
    {
        this.lasterror=USBStatusFail;return false;
    }

    return outbiao;
}

YT_GenKeyPair(KeyPath)
{
    var n; 
    var KeyPairInfo={
        PriKey:"",
        PubKeyX:"",
        PubKeyY:"",
    } 
    var KEYPAIR=this.NT_GenKeyPair(KeyPath);
    if(this.lasterror)return KeyPairInfo;
    KeyPairInfo.PriKey = this.ByteArrayToHexString(KEYPAIR.PriKey, ECC_MAXLEN);
    KeyPairInfo.PubKeyX = this.ByteArrayToHexString(KEYPAIR.PubKeyX, ECC_MAXLEN);
    KeyPairInfo.PubKeyY = this.ByteArrayToHexString(KEYPAIR.PubKeyY, ECC_MAXLEN);
    
    return KeyPairInfo;

}

Set_SM2_KeyPair(PriKey, PubKeyX, PubKeyY, SM2_UserName, KeyPath)
{

    var b_PriKey=this.HexStringToByteArray(PriKey);
    var b_PubKeyX=this.HexStringToByteArray(PubKeyX);
    var b_PubKeyY=this.HexStringToByteArray(PubKeyY);

    var b_SM2UserName  =Buffer.from(SM2_UserName);

    return this.NT_Set_SM2_KeyPair(b_PriKey, b_PubKeyX, b_PubKeyY, b_SM2UserName, KeyPath);


}

Get_SM2_PubKey(KeyPath)
{
   var PubKeyInfo={
    PubKeyX:"",
    PubKeyY:"",
    sm2UserName:"",
   }
    
    var  SM2_PubKeyInfo=this.NT_Get_SM2_PubKey( KeyPath);
   
    PubKeyInfo.PubKeyX = this.ByteArrayToHexString(SM2_PubKeyInfo.KGx, ECC_MAXLEN);
    PubKeyInfo.PubKeyY = this.ByteArrayToHexString(SM2_PubKeyInfo.KGy, ECC_MAXLEN);
    PubKeyInfo.sm2UserName= new Buffer(SM2_PubKeyInfo.sm2_UerName).toString();
    return PubKeyInfo;
  

}

SM2_EncBuf( InBuf, inlen, KeyPath)
{

    var  n, temp_inlen, incount = 0, outcount = 0;  
    var temp_InBuf = new Uint8Array(MAX_ENCLEN+ SM2_ADDBYTE)
    var OutBuf=Buffer.alloc(0);
    //InBuf.copy(OutBuf);
    while (inlen > 0)
    {
        if (inlen > MAX_ENCLEN)
            temp_inlen = MAX_ENCLEN;
        else
            temp_inlen = inlen;
        for (n = 0; n < temp_inlen; n++)
        {
            temp_InBuf[n] = InBuf[incount + n];
        }
        var temp_OutBuf = this.NT_SM2_Enc(temp_InBuf, temp_inlen, KeyPath);
        if(this.lasterror)return OutBuf;
        OutBuf = Buffer.concat([OutBuf,temp_OutBuf]);
        inlen = inlen - MAX_ENCLEN;
        incount = incount + MAX_ENCLEN;
        outcount = outcount + MAX_DECLEN;
    }

    return OutBuf;

}

SM2_DecBuf( InBuf, inlen, pin, KeyPath)
{

    var temp_inlen, n, incount = 0, outcount = 0;  
    var temp_InBuf = new Uint8Array(MAX_ENCLEN+ SM2_ADDBYTE)
    var OutBuf=Buffer.alloc(InBuf.length);
    //var b=new Buffer(InBuf)
    //b.copy(OutBuf);
    var OutBuf=Buffer.alloc(0);
    while (inlen > 0)
    {
        if (inlen > MAX_DECLEN)
            temp_inlen = MAX_DECLEN;
        else
            temp_inlen = inlen;
        for (n = 0; n < temp_inlen; n++)
        {
            temp_InBuf[n] = InBuf[incount + n];
        }
        var temp_OutBuf = this.NT_SM2_Dec(InBuf, temp_inlen, pin, KeyPath);
        if(this.lasterror)return OutBuf;
        OutBuf = Buffer.concat([OutBuf,temp_OutBuf]);
        inlen = inlen - MAX_DECLEN;
        incount = incount + MAX_DECLEN;
        outcount = outcount + MAX_ENCLEN;
    }
    return OutBuf;

}

SM2_EncString(InString,  KeyPath)
{
    var InBuf=Buffer.from(InString);
    var OutBuf=this.SM2_EncBuf(InBuf, InBuf.length, KeyPath);
    if(this.lasterror)return OutBuf;
    return  this.ByteArrayToHexString(OutBuf, OutBuf.length);

}

SM2_DecString(InString,  pin, KeyPath)
{
    var InBuf=this.HexStringToByteArray(InString);

    var OutBuf=this.SM2_DecBuf(InBuf, InBuf.length, pin, KeyPath);
      
    return OutBuf.toString();

}

YtSetPin(old_pin, new_pin, KeyPath)
{
    return  this.NT_Set_Pin(old_pin, new_pin, KeyPath);
}

Sub_YtSign(cmd, msg,  pin,  KeyPath)
{
    var OutSign;
    
    var MsgHashValue = sm3(msg);
    var Inbuf=new Buffer.from(MsgHashValue,'hex');
    var OutBuf = this.sub_NT_Sign(cmd, Inbuf,pin,KeyPath);
    if(this.lasterror!=0)return OutSign;
    OutSign = new Buffer(OutBuf).toString('hex')
    return OutSign;
}

YtSign(msg,  pin,  KeyPath)
{
    return this.Sub_YtSign(0x51,msg,pin,KeyPath)
}

YtSign_2(msg,  pin,  KeyPath)
{
    return this.Sub_YtSign(0x53,msg,pin,KeyPath)
}

CheckKeyByFindort_2()
    {
        //ʹ����ͨ�㷨����ָ���ļ�����
        var DevicePath = ""; //���ڴ����������·��
		DevicePath = this.FindPort_2(0, 1, -1619045854);
        return this.lasterror;
    }


     //ʹ�ô����ȵķ�����ָ���ĵ�ַ�ж�ȡ�ַ���
     ReadStringEx( addr,  DevicePath)
     {
         var nlen;
         //�ȴӵ�ַ0��ȡ��ǰд����ַ�������
         var OutData= this.YReadEx(addr, 1, "FFFFFFFF", "FFFFFFFF", DevicePath);
         if (this.lasterror != 0) return "";
         nlen = OutData[0];
         //�ٶ�ȡ��Ӧ���ȵ��ַ���
         return this.YReadString(addr + 1, nlen, "FFFFFFFF", "FFFFFFFF", DevicePath);
 
     }
     //ʹ�ôӴ����ȡ��Ӧ�����ݵķ�ʽ������Ƿ����ָ���ļ�����
     CheckKeyByReadEprom()
     {
         var n, ret;
         
          return 1;//���û��ʹ��������ܣ�ֱ�ӷ���1
         for (n = 0; n < 255; n++)
         {
             var DevicePath= this.FindPort(n );//���ڴ����������·��
             if (this.lasterror!= 0) return this.lasterror;
             var outString = this.ReadStringEx(0, DevicePath);
             if ((this.lasterror == 0) && (outString=="")) return 0;
         }
         return -92;
     }
    //ʹ����ǿ�㷨һ�����������������������Ч�ط�ֹ����
    CheckKeyByEncstring()
    {
        //�Ƽ����ܷ�����������������������������㣬ͬʱ�ڳ�����ʹ�ô�����ͬ���ļ������㣬Ȼ����бȽ�

        var n, ret;
        
        var InString;

         return 1;//���û��ʹ��������ܣ�ֱ�ӷ���1
        var  number1=Math.floor(Math.random()*65535); 
        var  number2=Math.floor(Math.random()*65535); 

        InString = number1.toString() + number2.toString();

        for (n = 0; n < 255; n++)
        {
           var DevicePath= this.FindPort(n );//���ڴ����������·��
            if (this.lasterror!= 0) return this.lasterror;
            if (this.Sub_CheckKeyByEncString(InString, DevicePath) == 0) return 0;
        }
        return -92;
    }

    Sub_CheckKeyByEncString( InString,  DevicePath)
    {
        //ʹ����ǿ�㷨һ���ַ������м���
        
		var outString = this.EncString(InString,DevicePath);
		if (this.lasterror != 0) return this.lasterror;
		var outString_2 = this.StrEnc(InString, "");
        if (outString_2.toUpperCase()==outString.toUpperCase())//�ȽϽ���Ƿ����
        {
            return 0;
        }
    
        return -92;
    }

    //?ʹ����ǿ�㷨�������������������������Ч�ط�ֹ����
    CheckKeyByEncstring_New()
    {
        var n, ret;
		var myrnd = Math.floor(Math.random()*500); 
		var  EncInString =["28821","21688","16125","29733","20684","15997","632","18270","7721","8528","6473","25874","16021","29553","10412","17810","4381","16325","6138","6866","18407","6092","15020","21089","25152","9641","6750","14195","18065","24093",
"24777","13530","31844","21131","25031","14088","1637","8949","17746","11790","23642","4092","20869","12191","1328","11490","21656","14604","20719","12683","12007","4424","12996","27766","31978","19173","15094","21704","24894","26132",
"12528","15426","28314","4776","19772","8517","12761","4627","4997","8404","23541","14693","19603","2192","3081","4947","8274","2236","14669","8750","20427","1593","15645","16871","3880","3210","31985","10768","32690","24528",
"13414","4061","18902","11983","24370","26653","22299","25831","17203","18757","11309","7195","6752","28005","25300","12044","23764","21552","17404","27388","10954","1272","431","25039","22171","28845","4373","23557","3777","29667",
"9336","27328","10198","30925","17732","6596","1684","14651","3587","16753","10709","8352","1118","30921","21651","19980","4894","10096","22504","13876","9263","14246","32014","25960","23193","26701","3937","24987","27784","16104",
"1624","11359","7494","6553","20365","25829","22331","24865","14524","2561","26098","23267","31166","23586","20501","6881","24206","24412","20847","5564","4421","32096","29929","21174","1052","18306","20109","15795","31598","22706",
"21893","6451","14262","22403","24091","4185","16269","6182","13241","26854","18861","24174","21225","21821","18160","16332","17238","26207","3153","9556","4553","7664","7400","28085","27179","8240","5105","12100","20872","1538",
"11972","6641","10","20198","30429","31054","23288","29440","3029","22158","3776","5395","3430","14980","18665","21631","9578","3999","4639","16199","12764","9203","18474","25612","3796","19250","14326","1041","142","8366",
"22411","25911","15714","26967","8214","17409","6092","5570","2014","26001","18533","25631","7246","18856","22503","8769","15344","31913","10540","3994","28782","2454","9006","24378","26771","3088","31495","22998","4680","25177",
"7666","8127","21655","32597","15176","2790","27049","23684","28290","12510","22731","3081","2365","1240","4196","27301","32047","6567","8192","29115","26165","957","4679","10573","13385","23338","26372","14844","30083","23971",
"11554","7947","16415","12409","15530","30811","15478","17052","4294","31855","20225","20129","16832","2665","25180","31928","7939","23562","20800","9396","26902","22453","28807","12295","11175","620","14636","7106","14206","4560",
"4680","6808","15493","7716","15124","22234","966","29769","21739","21627","18794","1987","3401","29452","14014","1202","26564","4033","31784","472","10265","18282","2870","21143","23585","22649","28815","30962","1495","9474",
"19967","14220","25939","21684","29806","17317","25296","5860","7657","5920","6314","1154","18327","25213","32087","8736","11203","7905","11636","498","23511","16396","21946","1480","31325","1634","15619","16660","5376","28898",
"28233","31465","7817","20272","679","20473","2274","29582","2902","29845","32531","1246","7087","5808","16203","28832","29485","24540","5328","31993","18284","5962","29197","31401","11811","25549","10893","5908","10029","11735",
"19704","20025","18052","8569","7450","31932","32322","20581","11740","4575","2211","29678","6984","24963","29181","20231","25735","5676","17101","12351","26085","17145","18860","5067","29387","5551","1364","25978","4036","10414",
"11935","25281","19576","29944","25223","7344","15795","25648","27686","6650","5982","665","11959","6385","26242","20753","12179","29061","27467","14111","16435","5963","4867","5346","18483","15219","4626","29979","12109","3792",
"7684","24367","26456","9172","18305","18719","5714","28815","29780","10637","24658","28854","31080","10681","20884","26522","21702","30599","26736","16940" ];
		var EncOutString =[ "3D140B586D1DA50E","A698849FE543A964","9B6701ECF0497921","001CC086AA389826","E8AC18C1EDB80FDC","6976C6E3A25F5488","4EE007313C074F5A","25635FD4159F20F0","5DF00AD53FE302F2","C9A8B90E8367A0F9","83C66ED51F805D25","E4EDB64CA2CF187E","E0AEE6DD95C1D4AC","8F618EC0985C7AE8","3DF6088DDD0C5815","AC8AFCF363B09CAB","22F0B0904C771483","75FE42CC706567FD","983C15F057E68689","FC1EE50FB91BF495","6A20CF9CA7AB9DE4","A909134ADB6FA77B","5E1FF9F71B0808B4","479BA6D188C94DD1","A7FD2B5A94EC2894","C1B1C8D4A996AFBD","268150D36AE35198","D63DDA8524C64843","DCD4BC0161C1DA89","2D3905202AE3BE1A",
"62AC6456C6B2F5DB","091CAA967DF88F91","054327016F9EC840","47C8AA2755C9EA73","674748ECD5E724D1","A6E2C7860D95441E","293AB1E0AA800B55","FD5524E8E8CE7CE4","1CBCA5780E476F47","2E0AD5E54F15E755","30A1DBFFD144AB00","9562A66952B5FF3E","381505C223ECB5FD","ABDCC134BC68115D","5DB5768917804EB5","D2F6E1405ED538A5","3E314A1A7873088B","FDB7CA7D6199A4E5","C43DD12CF597DD20","CF874A81F3251F08","36DE14EBA5BE1B07","A56F1BB96FEF6526","4037AEFD2D54EFF4","9E4A063EFAB2667E","17DB10F447C07C64","A97BA82DB02B2E54","AB5151FBB5FAF1E7","017EFDCECBA1F77C","2690450FC362AA78","B42F88A7C0F4616F",
"E05A8306279CD829","EFAFBCCFEF82E653","ECEC20A34178CC0F","FE4D46C8EC110671","8423C2FAA37014E3","25EA8E22A07BA258","B861D0E1C002791D","C2CD33536CFA4720","EB81169C35CEBAC3","6A8EC4F5CF237730","30A9C75B3DE512B1","89431CA9B0070DA9","692ECC03D42F1CF4","7613457AF1C8680A","48D8205BAD282B81","5EE583967A5152B7","7D3C8C43C12A4195","302E8BB420D5717E","46AED7EB9347ADD8","98EE88DE870CF414","4B7E81EEA133D10B","D7269ABF7632E962","9AC0E4D45243BE19","A61E6B9F07C82D35","6F31C82CDBE47670","DFBB91E3036383AD","71E019FBA8D1455E","40D955BC995D968C","FADD9DA4336F2834","C786BE6102758DAE",
"44C35E4CAF91A746","96095139BD7A904C","7E7A5731525DEDA1","DC05B088B3B1B679","4DE4BD30C749C2B6","6F361237AD6A96E3","289AE24A533D7024","3AC49B3C49DEA308","8CD75C3A07899225","EB3A6AD83653CB96","4E4FAEC8B5EDFD0D","FB470D82248332D1","C54B90CF4E2DF064","04186732D1588AAE","E962FBAFD551ED07","A54D4BD6060169E6","46B99006AF53B125","DC30F0D6684F513E","97915E13A9D7373E","1CC2CDB71DDA5517","3C280142D525456E","5037CF209F9A29B8","23EC00D567B1A7D5","4B4E029F2198DD49","D1019B58B273A09E","D991C4BF4E44D6B8","9FECB032B0240B82","B07F677327D9EE5F","AFBFED2174E16D2D","0EEAE40BF86661AC",
"043995037D04071A","3637BD2E13C0A0F0","0794AD916AF44EF4","4AB8CF7C1B5E6C67","11ABE8EB6C3295D5","D7A7EBFC6D7CF343","D751F6ECC62C38D1","F50566149B449F68","1AB8BC140C9AFB95","4FAE89D824A30C7F","4B4FF367DFCBA845","B00F285805E891AF","0A6B145ABC9436DA","BEC28800982192EC","538AA30BD725E59B","89F176F98FEDD525","2543C83A7DEE4E46","4A5ABA14CA4C8223","255C7D3E36AD0B6E","AEC439AD2C28F5AE","9E02F6C9A6E9D94D","C67090C98176C96B","E3F522D8649B5E42","8B5469F736AD4976","04EF766C38651DFB","30DFFF8485D164F2","15E238BBAE5ACC41","4BF91185F04F0DAA","D9A022A1BF75ED9E","40CE537E15B8E014",
"2E26E69BB64E96CC","1B2DB363EF182C1B","1746321C1CE62519","F515A7FA61D1F8C8","705CC487971D50C6","DDF492820CFCA6C2","D283EC10BD64F787","F600CC6DB34B159F","15B1BAA551DE9025","B92AD1CE48B5EFAF","51833A6B6E147808","3C6680781A0A4A87","6BFBA9F483E043E3","6B1DA12275C23E23","71C4099622D2D39E","098853B3C14C449F","813F5E0CAE329138","98F4F3DCF95B167B","ED89D73E280496AB","68E248AA57727663","18814287B1B213BA","F6CD840759A8939E","78DF80016E6DBD86","4DBCDAB6F463D6CC","C3D71EB7BD087CF7","81A99C31E2D1ACCE","5C7FC43049C89D47","92984FE7EB95CF9E","B16615909739AA74","999673B9DBFE2EC8",
"74865B9111DFF3F2","A6A2B37D170547D8","63F0DC6F67802C14","87948662BB4DE936","A7151103BF640231","CB661A7970EF3A10","F05B15D6455672DD","FB02C8335A7001D6","69AE9CE799378976","4524A1F86E8D2A11","20969C9F65F0E17E","46B657C7C715848F","48FC04A24AE46AC1","6F403CAC884564CB","9F441B53FE4AF0F6","7E8B12F595936933","0E4DBBFA01E10B40","36A8BB445300C8B1","F686C4E5C05BF482","499C2D5A22AE8A3A","E55BAAD3AB648D4A","6581010B99865897","292D22ACFEE427ED","E4B567EB9B3C9D30","97758EB5EC09D5B9","0E2EC807454D8AEC","655B4000160AC3DA","BB2E5D52CEE419EA","882CC5DB2BF99AFE","BA449687697E4BA9",
"85A65548B281513A","6028BCB5ABED417C","4EED0B079DC570E5","68A4F6C04600C534","357ABDC134B63C1B","3F13DC8AB956FB06","0BF7CD6822F62C4F","2CCE7CAC4F0A1E81","40CD4DF1ED74858C","4251BBDD6A35B077","4C158306C1B4C511","04B5686962D6D901","4FD7AED5F08C7DB4","EC1B709AB863BA5D","505A65A8E9B220C9","29802CCBAA5FFF87","EE139A0DE492FD29","167F7ECC6F91EB5E","34A61DA90E4A56F7","E694C6B80DAA25EC","7A0CF090503643DF","452987D90A3C92A3","A480592B66F71CF2","06A7629D8CE2B4C8","3D4D738DA445146D","84556FEE6B83E11D","6165974EA3A45C05","488FCF97601207E9","8346CA384C6610D0","A2222DD5AC3B557F",
"4321F2C3D51A399D","48B2EDF2524A2D82","B8F84431695335FE","8C6569F822882E80","0BF078993E9F48A1","29A5BEF27796A211","A909134ADB6FA77B","38A5CEF6AEC7E112","7A95B2853C1E4FF4","2C92D37E43610424","2F4B0D7E42AB339F","FECF7B37017CAC72","142E2AD430FC8694","66E10D6917EE4237","858D07826F919AEC","61F0D7ED0A649D81","CE1B1C71449CA62D","D21DA705A56CC258","0E15C788EEC89E5F","3D6C884D121D8B10","B61CC8F31E1238F2","F5A727B497CF00E5","EBDC2B578517A9C2","DFF449AA3DB4F1BC","7F7885F64D1D7DF7","66671B32DAFD9869","A6731CCFC6BBE782","0C04F46B28A8EC28","A21086B0AABD4277","F17106C491C2E0DA",
"E7DE97CBA6C03277","4D8C371EAD0B748F","6B36303A8E2A9611","6B99316F199CDD47","CCC34AD558FBFD9E","3B77AFE8F6BC7860","89233B8EEFC9D55B","424FFEB85CE3DE3F","0BFF3E8812CB165A","26D80D479DB43A94","E836B9567A752C4B","48D8205BAD282B81","2262491AB1F29222","DB1B1A973E36D2CC","1C888CBBF37D088F","52BDBD7FCC56BB9E","5B144FE7E169E7B8","FACE25DA88E2855D","4DA8E92935A2D798","4AA939D6CCA8CCFB","B7A1660508D77C78","A03C46BC78DD5215","A8CBAAC2D9044B7D","D1D4F3D8451E19A8","F967E4AE56E24777","F601AC1BC8B28031","4CAB43AD70B46D25","4B3040252A3E789E","BE08F0E47C11E66D","81122287FF74D5BD",
"D0BD3435F2989B57","8E17A5F6A7985432","2929AD0548631D9D","6CE87B7E2E4462EB","C1F6DD09A99ACD48","8FE6987FEE1202BE","F1B58F7A3A4DBF98","D53ED8DC0C776665","D776FA78E1458634","DBAB47A4F70428EF","4A4FBD7463942E51","AE83F2BD599249B4","B9C557FCA8152E81","96690592BE60B219","A8158EBABD38A719","7C283789CF30915C","A7DA21AC2FC0B4C1","7A715573972357EF","88757A7D8A154063","DB66CAFB6804BD57","7DC38EDE51036D42","C3759AE05439F21F","BB1E5779BA2F4E92","AAA970E46EDE3DFB","D61FE198D06A37C2","96DE52DB9F7CF8CF","1696A9B726FFF22D","23B356E93228DD4D","6A951EA3193ABD3A","23FCB0352452112A",
"A21086B0AABD4277","7FD61D31C071142E","A7DB464703C4CEB9","C43FED22B96A3403","5EA2A787A17EC635","567CB943BA4E30D2","7CA91CFE01B15BFA","BF93AC9E48B1BE98","17EB2BE3C9983994","81D3FD3AEC99A6EA","EBB34E93993804F5","61D3A07823017B19","D8D3FC250FB9F4F0","752D2ED0B92B96AD","224C93E7F4BF01F7","8825CD59236238B3","8E48535EF4DA9EFE","231630320A4088D8","293DC6C72DEF82E0","05D1D89F0380A10B","CA7ACD606E1E4DDA","8D53589D79AB4B1F","6EE61139CA7228B1","E5AECC1A1B2D3E53","184E76A140C07E22","4C378D4ED0399D6F","C10ABFA555029C0E","B4CA01DD7A7DEC91","1A7F18218DB551C6","92FEE7BC283AB612",
"B886328143CA296B","2CE261AE15B5ED33","72E3B043BE7A2644","E25900D3CD0B3B90","323E5EA74DA1D911","9DEDCEF313EDE11F","3AA0C65D1A2CD57A","DBBEF13F81F2673A","2EBD05FBF1650D64","2D08753C26C02C12","7208703D2EEEFF00","D97BB0E60B25BEAC","9C9FEB994805EAD1","16552D521AE8C8A9","6E985A69E3AB7A06","0B72ED215420139D","9392F3CF157A833A","5FEFF544735E93B9","845EE57DD8573D02","C49F06D7D0F802C3","BF81061B4A92EF66","617B142D08AEAEEA","9B4EF51AA6DAF571","E9D88257C003C51D","AF5ABD8860FE4EAB","C2E04940A3E20FD3","A7FE7A01D18FDC84","F443D5A4341DE694","A0EDAAE1F71BF701","B43BC3CF19CD825B",
"410FD806AEE2B922","F5F6EDFA69F63C5C","094FC8C603A9F3B6","217500BBEC48786C","2C051141E9E1AAE7","316E356FCD61C961","95CB3F9D9FA6E409","B7BF7101391E97D7","D40F0B69BFF34CFE","F287C1DE52D822F7","42DF0A22A5236D82","A423502AD0C7850B","B4B4DB3247BC5EBF","E38FD28455CB9F97","3F0FB57D453284B4","7496FD73F59A6A79","625F35B9A9CF66DE","83CCF2E3C69B6D55","7639FE0EC48ACDDE","18078770B236E576","AA10FD3CD19E3482","940F82DAD8281D88","4194DD426F37B5C3","8088493E09C512AD","B66B0D3A8EFE014E","07E8ACF3E450E221","5291C03C2EBB40B3","0E4D5DA98E6B2F74","46FC87BAE4EE0817","A7A9963C1C46EB30",
"15E4E77B85BAC03A","551B57876F4C88B4","1971E4B26240419F","44D7D8B2F77D9E25","1372CC9E877F109D","70670CAF9E08DB9C","D7FEDD7E9FD97129","05726628D9C989AA","D1482F31651B0BB5","1C0E8C5B0D1FF7F0","BA25F5E1C0C19686","D1D91BCE0B69A424","C789880C03DAB1F3","55935AF6AE3B9A71","7EDC4FBE694018F0","4572768914A0545A","4A1062214EE95A5D","988310DF65F30641","D7C0BE9124927B1E","DF8070B341663609","50137F213B5245BF","D8D9C5EFE0DC6AD6","2077E26D46764633","677A12FCD0FD9FFB","EAC8D714C2B65C2E","FD86A3B263D44983","5221F7A8A8608971","1548FF2B29CE7E5D","ECDA5BF1D4163651","FAFB5FBD89D04BA1",
"124BB5E5A7325E94","80C10154BCE302AB","8A733C86B97E23FF","757BA2853DCD55B9","B8A8D31C32E1BACE","2B1F15C5C430EFE3","92984FE7EB95CF9E","CD058D79DF4FA521","9448198FE6D27C8F","15DC3D9E0CABD339","76E65A164CB4F0C2","4A074F54F39CDB2E","80091FE943E4F515","7C71B5323234040E","5D29F1F81DE61FBF","D8467C7C99EBC843","B68369540E2FB3EC","3FD3AE210E722F0B","6C0CE0076697CE4C","9C4419EB3F390DE3","4A73A9DFBC96A65C","651D8E6DFDFFC0B8","356E748F0767515E","E8EF39CB71968292","60445A8C6DC766AD","C8E47A544FE3034B","D1B2493A58970A45","8C4852CCDA40049A","7FD4575EF258ADE4","B06795950B25B1FB",
"D93E812C4592C9E6","9954AFDFD3814383","B2B66BF034E4C418","7CB8855486C48F3F","825E1AA71819BF05","E191E6176C627683","87849AE033F7A18B","C10ABFA555029C0E","28ACF285F3B42541","F067010382DA43AB","E3DA2841F86BEDDF","992EAA48D3891F6D","88A8FF1C04166C99","C3F3B9B18C42991A","69358D85D68F447F","5F035B54D77EBB06","5510C5C2B6DBE328","C46F03D76918F0EF","8D9B282A16B6C81A","FF162E3DCF8F6642" ];
         return 1;//���û��ʹ��������ܣ�ֱ�ӷ���1
		//@NoSupNewKeyEx  return 2;//���û��ʹ��������ܣ�ֱ�ӷ���2

        var mEncInString=EncInString[myrnd];
        var mEncOutString=EncOutString[myrnd];
        for (n = 0; n < 255; n++)
        {
            var DevicePath= this.FindPort(n );//���ڴ����������·��
            if (this.lasterror != 0) return this.lasterror;
            
			var outString = this.EncString_New(mEncInString, DevicePath);
			if ((this.lasterror == 0) && (outString.toUpperCase()==mEncOutString.toUpperCase())) return 0;
        }
        return -92;
    }

}

//vid,pid
Sk.VID = 0x3689;
Sk.PID = 0x8762;
Sk.PID_NEW = 0X2020;
Sk.VID_NEW = 0X3689;
Sk.PID_NEW_2 = 0X2020;
Sk.VID_NEW_2 = 0X2020;


module.exports = Sk;



   