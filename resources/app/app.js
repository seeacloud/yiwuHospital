let $ = require('jquery')
const config = require("./config");


$(function () {

    $(document).bind('keydown', function (evt) {
        console.log(evt.keyCode)
        if (evt.keyCode == 38) {
            console.log('remote click prev')
            if (config.zeroPoint == 'left') {
                if (currentPoint > 0 && !isMoving) {
                    console.log('btn-prev clicked --------------------')
                    isMoving = true
                    targetPoint = currentPoint - 1
                    moveScreen(targetPoint, config.id)
                }

            }
            if (config.zeroPoint == 'right') {
                if (currentPoint < config.posArr.length - 1 && !isMoving) {
                    console.log('btn-prev clicked --------------------')
                    isMoving = true
                    targetPoint = currentPoint + 1
                    moveScreen(targetPoint, config.id)
                }
            }
        }//prev end

        if (evt.keyCode == 40) {
            console.log('remote click next')
            if (config.zeroPoint == 'left') {
                if (currentPoint >= 0 && currentPoint < config.posArr.length - 1 && !isMoving) {
                    console.log('btn-next clicked+++++++++++++++')
                    isMoving = true
                    targetPoint = currentPoint + 1
                    moveScreen(targetPoint, config.id)
                }
            }
            if (config.zeroPoint == 'right') {
                if (currentPoint > 0 && !isMoving) {
                    console.log('btn-next clicked+++++++++++++++')
                    isMoving = true
                    targetPoint = currentPoint - 1
                    moveScreen(targetPoint, config.id)
                }
            }
        }//btn next end

        if (evt.keyCode == 9) {

            console.log('remote home clicked')
            if (!isMoving && currentPoint > 0) {
                console.log('click on home btn hhhhhhhhhhhhhhhhhhhh')
                // isMoving=true
                targetPoint = config.originPoint
                moveScreen(targetPoint, config.id)
            }
        }//btn home end
    })
    const {ipcRenderer: ipc} = require('electron');
    $('#close-btn').on('click', function () {
        ipc.send('close')
    })
    console.log('PronexServer v3.0, 21942305@qq.com')
    //++++++++++++++++++++
    const CryptoJS = require('./node_modules/crypto-js')
    //
    // let myDate=new Date().getTime()
    // console.log('myDate:',myDate)
    // const CryptoJS=require('crypto-js')
    //
    // let aseKey='Pronex88'
    // let msg=myDate+'-9'
    //
    // let encrypt=CryptoJS.AES.encrypt(msg,CryptoJS.enc.Utf8.parse(aseKey),{
    //
    //     mode:CryptoJS.mode.ECB,
    //     padding:CryptoJS.pad.Pkcs7
    // }).toString()
    //
    // console.log('encrypt: ',encrypt)

    let codeArrTemp = []
    // console.log('codeArrTemp: ',codeArrTemp)


    let aseKey = 'Pronex88'
    let lsc = false
    $('#code-confirm').on('click', function () {
        $('#lisence-out').hide()
        $('#err-info').hide()
        let encrypt = $('#input-code').val()
        var decrypt = CryptoJS.AES.decrypt(encrypt, CryptoJS.enc.Utf8.parse(aseKey), {
            mode: CryptoJS.mode.ECB,
            padding: CryptoJS.pad.Pkcs7
        }).toString(CryptoJS.enc.Utf8)
        if (decrypt == '') {
            console.log('code wrong')
            $('#err-info').show()
        } else {
            console.log('decrypt: ', decrypt)

            if (codeArrTemp.indexOf(encrypt) == -1) {
                $('#right-info').show()
                $('#err-info').hide()
                console.log('codeArrTemp: ', codeArrTemp)
                codeArrTemp.push(encrypt)
                let times = decrypt.substr(decrypt.length - 2, 2)
                console.log('times: ', times)
                if (times == 99) {
                    times = 9999999
                }
                storage.set('lscky', {remain: times, codeArr: codeArrTemp}, function (error) {
                    if (error) throw error
                })
            } else {
                console.log('lisence out of date')
                $('#lisence-out').show()
            }
        }
    })


    //+++++++++++++++++

    // -------------
    const storage = require('electron-json-storage')
    const os = require('os')

    const {remote} = require('electron')
    let path = require('path')

    let exePath = path.dirname(remote.app.getPath('exe'))
    // console.log('exePath: ',exePath)
    const defaultDataPath = storage.getDefaultDataPath()
    storage.setDataPath(exePath)
    // console.log('defaultPath: ', defaultDataPath)
    const dataPath = storage.getDataPath()
    // console.log('dataPath: ', dataPath)

    const {ipcRenderer} = require('electron')

    storage.get('lscky', function (error, data) {
        if (error) throw error
        // console.log('data: ',data)

        codeArrTemp = data.codeArr
        if (data.remain != null) {

            if (data.remain > 0) {
                lsc = true
                // console.log(data.remain)
                let tempData = data.remain - 1
                storage.set('lscky', {remain: tempData, codeArr: codeArrTemp}, function (error) {
                    if (error) throw error
                })
                sp.open(function (error) {
                    // console.log('lsc: ',lsc)
                    if (error) {
                        console.log(error)
                    } else {
                        if (config.zDir === 'ccw' && config.autoZero) {

                            sp.write(composeCmd4('xxxxxx', ''))
                            setTimeout(function () {
                                backZeroCCW(config.id)
                            }, 1000)

                        }
                        if (config.zDir === 'cw' && config.autoZero) {
                            sp.write(composeCmd4('xxxxxx', ''))
                            setTimeout(function () {
                                backZeroCW(config.id)
                            }, 1000)

                        }
                    }
                })
            } else {
                $('#cover').show()
                lsc = false
            }

        } else {
            console.log('xxx')
            storage.set('lscky', {remain: 98, codeArr: []}, function (error) {
                if (error) throw error
            })
        }
    })

    // --------------
    let config = require('./config')
    let hexTrans = require('./hexTransform')
    let crc = require('./crc')
    // console.log(crc.ToModbusCRC16(Buffer.from('010660400001', 'hex')))


    // 全局变量
    // 完成回零之前，当前点位为‘-1’
    let tempPos
    let currentPoint = -1
    let targetPoint
    let intv
    let zDir = config.zDir
    let intvArr = []
    let autoMove = false
    let slideLoop = false
    let isMoving = false
    let repeatPosCount = 0

    let devBtnNum = 0
    $('#dev-btn').on('click', function () {
        devBtnNum++
        if (devBtnNum >= 5) {
            console.log('open dev')
            ipc.send('opendev')
            devBtnNum = 0
        }

    })

    $('#btn-prev').on('click', function () {
        if (config.zeroPoint == 'left') {
            if (currentPoint > 0 && !isMoving) {
                console.log('btn-prev clicked --------------------')
                isMoving = true
                targetPoint = currentPoint - 1
                moveScreen(targetPoint, config.id)
            }

        }
        if (config.zeroPoint == 'right') {
            if (currentPoint < config.posArr.length - 1 && !isMoving) {
                console.log('btn-prev clicked --------------------')
                isMoving = true
                targetPoint = currentPoint + 1
                moveScreen(targetPoint, config.id)
            }
        }
    })

    $('#btn-next').on('click', function () {

        console.log('click next')
        if (config.zeroPoint == 'left') {
            if (currentPoint >= 0 && currentPoint < config.posArr.length - 1 && !isMoving) {
                console.log('btn-next clicked+++++++++++++++')
                isMoving = true
                targetPoint = currentPoint + 1
                moveScreen(targetPoint, config.id)
            }
        }
        if (config.zeroPoint == 'right') {
            if (currentPoint > 0 && !isMoving) {
                console.log('btn-next clicked+++++++++++++++')
                isMoving = true
                targetPoint = currentPoint - 1
                moveScreen(targetPoint, config.id)
            }
        }


    })

    // init swiper

    let Swiper = require('./swiper-4.5.3/js/swiper.min')


    $('#btn-home').on('click', function () {
        if (!isMoving && currentPoint > 0) {
            console.log('click on home btn hhhhhhhhhhhhhhhhhhhh')
            // isMoving=true
            targetPoint = config.originPoint
            moveScreen(targetPoint, config.id)
        }

    })

    $('#btn-left').on('click', function () {
        currentPoint = -1
        backZeroCCW(config.id)
        autoMove = false
    })

    $('#btn-right').on('click', function () {
        currentPoint = -1
        backZeroCW(config.id)
    })
    $('#btn-loop').on('click', function () {

        if (!slideLoop) {
            slideLoop = true
            autoMove = false
            if (currentPoint < config.posArr.length - 1) {
                targetPoint = currentPoint + 1
            } else {
                targetPoint = 0
            }

            moveScreen(targetPoint, config.id)
        } else {
            slideLoop = false
        }

    })

    $('#btn-auto').on('click', function () {
        console.log('click on btnAuto')
        autoMove = true
        slideLoop = false
        if (currentPoint < config.posArr.length - 1) {
            targetPoint = currentPoint + 1
            moveScreen(targetPoint, config.id)
        }
        if (currentPoint == config.posArr.length - 1) {
            targetPoint = 0
            moveScreen(targetPoint, config.id)
        }
    })

    // move screen freely
    $('#btn-go').on('click', function () {
        console.log('click on goBtn')
        console.log($('#txt-pos').val())
        let posVal = $('#txt-pos').val()

        moveScreenByInput(posVal, config.id)
    })

    $('.title-version').on('click', function () {
        $('.btn-advanced').toggleClass('btn-group-flex')
    })

    $('#btn-pause').on('click', function () {
        pauseMove(config.id)
    })
    $('#btn-start').on('click', function () {
        startMove(config.id)
    })

    let bdArr = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200]
    let SerialPort = require('serialport')
    let sp = new SerialPort(config.com, {
        baudRate: bdArr[config.bdRate],
        dataBits: 8,
        parity: 'none',
        stopBits: 1,
        flowControl: false,
        autoOpen: false
    }, false)

    let zeroDone = false

    function unEnable(motorId) {
        console.log('unEnable...')
        sp.write(composeCmd4(motorId + '0660400001', ''))
    }

    // const ByteLength=require('@serialport/parser-byte-length')
    const Delimiter = require('@serialport/parser-delimiter')
    const parser = sp.pipe(new Delimiter({delimiter: [1, 3, 4]}))


    let requestPos
    let rafNum = 0
    let posVal  //当前电机位置，单位毫米

    function drawBg() {
        // console.log('reqeustPos...')
        requestPos = window.requestAnimationFrame(drawBg)
        // resetTimer()
        if (rafNum % 2 == 0) {
            readPos('01')
            if (posVal >= 10) {
                $('#bg-img').css("transform", `translateX(${(-config.originPix + posVal * config.pixMM)}px)`)
            }
        }
        rafNum++
        // console.log('rafNum: ',rafNum)
    }


    $('#video-screen-saver').on('click', function () {

        
        console.log('click screen saver')
        
       

        if (zeroDone&&currentPoint>-1) {
            userClick=true
            startTimer()
            $('#video-screen-saver').hide()
            $('.btns-con').show()
            $('#video-main').show()

            if(config.devMode)
                {
                    
                }else{
                    $('.btns-con').addClass('btn-opacity-0')
                    $('#sec-btn-group').addClass('btn-opacity-0')
                    $('#doctor-intro-btn').addClass('btn-opacity-0')
                }
        }


    })

    let mySwiper

    let currentDoctor=1;// 当前是哪位医生，当前医生的编号，根据编号加载内容，配置按钮
    let introPageNum=0;//有按钮的页面数量
    let btnsNum=0;//当前医生的按钮数量,section buttons
    let currentIndex=0;//当前swiper-slide索引
    let doctorImgNum=0;//当前医生图片数量
    let userClick=false;//用户是否点击了按钮

    $('.btn-index').on('click', function () {

        startTimer()

        console.log('click on btn-index','isMoving:',isMoving)
        //hide btn-index and show them after 1sedond

        $('.btns-con').hide()
        setTimeout(function(){
            $('.btns-con').show()
        },2000)

        if(!isMoving)
        {
            doctorImgNum= $(this).data('doc-num')
        let id=$(this).attr('id').substring(4)
        currentDoctor=id
        // isMoving=true
        targetPoint=currentDoctor-1
        moveScreen(targetPoint, config.id)

        introPageNum=$(this).data('intropagenum')
        btnsNum=$(this).data('btnnum')
//先加载图片，但暂时不显示，等移动到相应点位，再显示医生对应图片，如果当前医生==当前点位，立即显示
        // loadDoctorImgs(doctorImgNum) //推迟加载，等移动到相应点位，再显示医生对应图片

        if(currentDoctor==currentPoint+1)
        {
            $('#doctor-swiper-con').show()
            loadDoctorImgs(doctorImgNum)
        }else{
            $('#doctor-swiper-con').hide()
        }

        console.log(`当前是第${id}位医生，简介共${introPageNum}页，按钮数量${btnsNum}个`)
        }
        
        
    })

   
    
    function loadDoctorImgs(n){
        // console.log('load doctor imgs: ',n)

        $('#doctor-swiper-con').empty()
        if(userClick)
        {
            $('#doctor-swiper-con').show()
        }
       

        $('#doctor-swiper-con').append(`
                <div class="swiper-container">
                    <div class="swiper-wrapper" id="swiper-wrapper"></div>
                </div>            
            `)
        for(let i=1;i<=n;i++){
            $('#swiper-wrapper').append(`
                <div class="swiper-slide">
                    <img src="./img/doctor-imgs/${currentDoctor}/${i}.jpg" alt="">
                </div>
            `)
        }

        mySwiper=new Swiper('.swiper-container',{

            direction:'horizontal',
            loop:false
            
         })

         //hide some btns

         

        $('#doctor-swiper-con').append(`
            <img id="img-prev" src='./img/buttons/prev.png'>
            <img id="img-next" src='./img/buttons/next.png'>
        `)  

        // add intro btns to change doctor-intro

        $('#doctor-swiper-con').append(`
            <div id="doctor-intro-btn">
                
            </div>
        `)
        $('#doctor-swiper-con').append(`
            <div class="sec-btn-group" id="sec-btn-group">
                
            </div>
                                
            `)
        // add section btn to sec-btn-group 分两种情况，最后一个大目录格式不同

      
        for(let i=1;i<=btnsNum;i++){
            $('#sec-btn-group').append(`
               
                    <div class="sec-btn" id="sec-btn-${i}"></div>
              
                                    
                `)
        }

        $('#sec-btn-group').addClass(`padding-${btnsNum}`)

// 第十个目标特殊处理
        if(currentDoctor==10)
        {
            // $('#sec-btn-group').empty()
            $('#sec-btn-group').removeClass(`padding-${btnsNum}`)
            $('#sec-btn-group').addClass('sec-btn-group-grid')
            $('.sec-btn').addClass('sec-btn-grid-item')
    
        }

        $('.sec-btn').on('click',function(){

            console.log(`currentDoctor-${currentDoctor}`,$(this).attr('id'))

            //goto target swiper-slide 

            let slideId=config.btnTargetArr[Number(currentDoctor)-1][Number($(this).attr('id').substring(8))-1]

            console.log(`slideId:${slideId}`)

            mySwiper.slideTo(slideId-1,0)
//toggle btns
            $('#img-prev').show()
            $('#img-next').show()
            $('#img-return').show()
            $('#img-home').hide()
        })
//取消sec-btn-13的点击事件
        // $('#sec-btn-13').off('click')
        // function toggleBtns(show){
        //     if(show){
        //         $('#img-prev').show()
        //         $('#img-next').show()
        //         $('#img-return').show()
        //     }else{
        //         $('#img-prev').hide()
        //         $('#img-next').hide()
        //         $('#img-return').hide()
        //     }
        // }       
        


        // add home btn to main index.mp4

        $('#doctor-swiper-con').append(`
            
            <img id="img-home" src='./img/buttons/home.png'>
            `)

        // add return btn to slide page 1
        $('#doctor-swiper-con').append(`
            
            <img id="img-return" src='./img/buttons/return.png'>
            `)



        $('#img-prev').on('click', function(){
            console.log('click on prev')
            if(currentIndex>introPageNum)
            {
                mySwiper.slidePrev()
            }
            
        })

        $('#img-next').on('click', function(){
            console.log('click on next')
            mySwiper.slideNext()
        })

        $('#img-home').on('click', function(){
            console.log('click on home')
            $('#doctor-swiper-con').hide()
            $('#doctor-swiper-con').empty()
        })

        $('#img-return').on('click', function(){
            console.log('click on return')
            mySwiper.slideTo(0,0)
        })
        
        $('#img-prev').hide()
        $('#img-next').hide()
        $('#img-return').hide()
        
        
         mySwiper.on('slideChange', function(){
            console.log('slideChange')
          currentIndex = mySwiper.activeIndex
            console.log('currentIndex: ',currentIndex)
            if(currentIndex<introPageNum){
                $('#img-home').show()
                $('.sec-btn-group').show()
                if(introPageNum>1)
                {
                    $('#doctor-intro-btn').show()
                }
               
                $('#img-return').hide()
                $('#img-prev').hide()
                $('#img-next').hide()
            }else{
                $('#img-home').hide()
                $('.sec-btn-group').hide()
                $('#doctor-intro-btn').hide()
                $('#img-return').show()
                $('#img-prev').show()
                $('#img-next').show()
            }
            
        })

        //hide doctor-intro-btn when intro page <2

        $('#doctor-intro-btn').on('click',function(){

            console.log($(this).attr('id'))
        
            if(mySwiper.activeIndex==0)
            {
                mySwiper.slideTo(1,0.5)
            }else{
                mySwiper.slideTo(0,0.5)
            }

        })
        if(introPageNum==2)
        {
            $('#doctor-intro-btn').show()
        }else{
            $('#doctor-intro-btn').hide()
        }
       
        if(config.devMode)
            {
                
            }else{
                $('.btns-con').addClass('btn-opacity-0')
                $('#sec-btn-group').addClass('btn-opacity-0')
                $('#doctor-intro-btn').addClass('btn-opacity-0')
            }
    }


    //timer fucntions

    let timer=null;
  
    function startTimer() {
        console.log('start timer')
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
            console.log('30s timer timeout')
            timer = null;
            $('#video-screen-saver').show()
            $('.btns-con').hide()
            $('#doctor-swiper-con').hide()
            $('#doctor-swiper-con').empty()

        }, config.timer*1000);
    }
    
//     function resetTimer() {
//         if (timer) {
//             clearTimeout(timer);
//             timer = null;
//         }
//     }
// 添加用户交互事件监听
// document.addEventListener('mousedown', startTimer);
// document.addEventListener('keydown', startTimer);
// document.addEventListener('touchstart', startTimer);
    


    parser.on('data', function (data) {

        // console.log(data)
        // console.log('data:', data.toString('hex'))
        let dataStr = data.toString('hex')
        // console.log('raw data: ',dataStr)
        // let posVal  //当前电机位置，单位毫米

        posVal = hexTrans(dataStr.substr(0, 8))
        posVal = posVal / config.mmRatio
        console.log('current pos: ', posVal)

        if (posVal !== tempPos) {
            tempPos = posVal
        } else {
            repeatPosCount++
            if (repeatPosCount > 100) {
                // currentPoint = -1
                // backZeroCCW(config.id)
                // console.log('re-init')
                // repeatPosCount=0
            }
        }


        if (zeroDone) {


            if (Math.abs(posVal - config.posArr[targetPoint]) <= config.deltaDist) {


                if (targetPoint != currentPoint) {
                    currentPoint = targetPoint

                    // loadDoctorImgs(doctorImgNum)
                   

                    setTimeout(function () {
                        msgOn = false
                        cancelAnimationFrame(requestPos)
                        rafNum = 0
                        isMoving = false
                        let buf = Buffer.from('P' + String(Number(currentPoint) + 1))

                        server.send(buf, 0, buf.length, 6666, 'localhost')

                        let buf2 = Buffer.from(String(Number(currentPoint) + 1))

                        setTimeout(function () {
                            server.send(buf2, 0, buf2.length, 6666, 'localhost')
                        }, 20)


                        console.log('serverSend: ', currentPoint + 1)


                        // unEnable(config.id)
                        // load swiper
                        loadDoctorImgs(doctorImgNum)

                        if(userClick)
                            {
                                $('#doctor-swiper-con').show()
                            }else{
                                $('#doctor-swiper-con').hide()
                            }

                        if(config.devMode)
                            {
                                
                            }else{
                                $('.btns-con').addClass('btn-opacity-0')
                                $('#sec-btn-group').addClass('btn-opacity-0')
                                $('#doctor-intro-btn').addClass('btn-opacity-0')
                            }


                    }, 1000)

                }


                // 循环运动

                if (slideLoop) {
                    if (currentPoint < config.posArr.length - 1) {
                        targetPoint = config.posArr.length - 1
                        moveScreen(targetPoint, config.id)
                    }
                    if (currentPoint == config.posArr.length - 1) {
                        targetPoint = 0
                        moveScreen(targetPoint, config.id)
                    }
                    if (currentPoint == 0) {
                        targetPoint = config.posArr.length - 1
                        moveScreen(targetPoint, config.id)
                    }
                }


                if (autoMove) {
                    if (currentPoint < config.posArr.length - 1) {
                        targetPoint = currentPoint + 1
                        moveScreen(targetPoint, config.id)
                    }
                    if (currentPoint == config.posArr.length - 1) {
                        targetPoint = 0
                        moveScreen(targetPoint, config.id)
                    }
                }

            }
        } else {
            if (posVal == 0 && currentPoint == -1) {
                isMoving = false
                console.log('--- zero done ---')
                zeroDone = true
                cancelAnimationFrame(requestPos)
                rafNum = 0
                targetPoint = Number(config.originPoint)
                setTimeout(function () {
                    moveToOrigin(targetPoint, config.id)
                }, 1000)
            }
        }


    })


    // 给电机上电
    // 驱动器上电初始化=01066040000157de
    // 驱动器正常运行，但电机未使能，松开刹车=010660400003d61f
    // 电机给电，处于可运行状态=01066040000fd61a

    // let initDriver = () => {
    //     console.log('init motor')
    //     sp.write(Buffer.from(config.id+'066040000157de', 'hex'))
    // }
    //
    // function releaseBreak() {
    //     console.log('release break')
    //     sp.write(Buffer.from(config.id+'0660400003d61f', 'hex'))
    // }
    //
    // function readyServo() {
    //
    //     console.log('ready motor')
    //     sp.write(Buffer.from(config.id+'066040000fd61a', 'hex'))
    // }

    // *******设置为回零模式*******=01066060000617d6

    // *******选择回零方式-2********=01066098000297e4


    // ********设定回零参数*********
    // 回零加速度=0106609a03e8b75b
    // 回零速度=01106099000204000000649340
    // 开始运行=01066040001fd7d6
    // 暂停运行=01066040011fd646


    // read pos
    // const readPos = Buffer.from('0103606400029BD4', 'hex')

    function backZeroCCW(motorId) {
        console.log('back to zero CCW', motorId)

        // 驱动器上电初始化
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040000157de', 'hex'))
            sp.write(composeCmd4(motorId + '0660400001', ''))
        }, 50)
        // 驱动器正常运行，但电机未使能，松开刹车
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'6060400003d61f', 'hex'))
            sp.write(composeCmd4(motorId + '6060400003', ''))
        }, 100)
        // 电机给电，处于可运行状态
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040000fd61a', 'hex'))
            sp.write(composeCmd4(motorId + '066040000f', ''))
        }, 150)

        // 设置回零模式
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066060000617d6', 'hex'))
            sp.write(composeCmd4(motorId + '0660600006', ''))
        }, 200)
        // 选择回零方式2
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066098000297e4', 'hex'))
            sp.write(composeCmd4(motorId + '0660980002', ''))
        }, 250)

        // 设置回零加速度
        setTimeout(function () {
            // sp.write(Buffer.from('0106609a03e8b75b','hex'))
            setZAcc(config.zACC, motorId)
        }, 300)
        // 设置回零速度为10rps
        setTimeout(function () {
            // sp.write(Buffer.from('01106099000204000000649340','hex'))
            setZSpeed(config.zSpeed, motorId)
        }, 350)
        // 设置零位偏移速度10rps
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'10609b000204000000641299', 'hex'))
            sp.write(composeCmd8(motorId + '10609b00020400000064', ''))
        }, 400)
        // 设置零位偏移量为1000
        setTimeout(function () {
            // sp.write(Buffer.from('0110607c000204000003e85c62','hex'))
            setZOffset(config.zOffset, motorId)
        }, 450)

        // 开始运行
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040001fd7d6', 'hex'))
            sp.write(composeCmd4(motorId + '066040001f', ''))
        }, 500)

        // 暂停运行
        // setTimeout(function () {
        //     sp.write(Buffer.from('01066040011fd646','hex'))
        // })

        setTimeout(function () {
            requestAnimationFrame(drawBg)
        }, 1000)

    }

    function backZeroCW(motorId) {
        console.log('back to zero CW')

        // 驱动器上电初始化
        setTimeout(function () {
            sp.write(Buffer.from(motorId + '066040000157de', 'hex'))
        }, 50)
        // 驱动器正常运行，但电机未使能，松开刹车
        setTimeout(function () {
            sp.write(Buffer.from(motorId + '6060400003d61f', 'hex'))
        }, 100)
        // 电机给电，处于可运行状态
        setTimeout(function () {
            sp.write(Buffer.from(motorId + '066040000fd61a', 'hex'))
        }, 150)

        // 设置回零模式
        setTimeout(function () {
            sp.write(Buffer.from(motorId + '066060000617d6', 'hex'))
        }, 200)
        // 选择回零方式1
        setTimeout(function () {
            // sp.write(Buffer.from(motorId + '0660980001d7e5', 'hex'))
            sp.write(composeCmd4(motorId + '0660980001', ''))
        }, 250)

        // 设置回零加速度
        setTimeout(function () {
            // sp.write(Buffer.from('0106609a03e8b75b','hex'))
            setAcc(config.zACC, motorId)
        }, 300)
        // 设置回零速度
        setTimeout(function () {
            // sp.write(Buffer.from('01106099000204000000649340','hex'))
            setZSpeed(config.zSpeed, motorId)
        }, 350)
        // 设置零位偏移速度
        setTimeout(function () {
            // sp.write(Buffer.from(motorId + '10609b000204000000641299', 'hex'))
            sp.write(composeCmd8(motorId + '10609b00020400000064', ''))
        }, 400)
        // 设置零位偏移量为1000
        setTimeout(function () {
            // sp.write(Buffer.from('0110607c000204000003e85c62','hex'))
            setZOffset(config.zOffset, motorId)
        }, 450)

        // 开始运行
        setTimeout(function () {
            sp.write(composeCmd4(motorId + '066040001f', ''))
        }, 500)

        // 暂停运行
        // setTimeout(function () {
        //     sp.write(Buffer.from('01066040011fd646','hex'))
        // })

        setTimeout(function () {
            requestAnimationFrame(drawBg)
        }, 1000)

    }

    // require('./js/gsap.min')


    function moveToOrigin(targetP, motorId) {
        console.log('--move to origin')

        // 驱动器上电初始化
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040000157de', 'hex'))
            sp.write(composeCmd4(motorId + '0660400001', ''))
        }, 50)
        // 驱动器正常运行，但电机未使能，松开刹车
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'6060400003d61f', 'hex'))
            sp.write(composeCmd4(motorId + '6060400003', ''))
        }, 100)
        // 电机给电，处于可运行状态
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040000fd61a', 'hex'))
            sp.write(composeCmd4(motorId + '066040000f', ''))
        }, 200)
        // 设置为位置模式
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'06606000015614', 'hex'))
            sp.write(composeCmd4(motorId + '0660600001', ''))
        }, 300)
        // 设置速度
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'1060810002040000000a1206','hex'))
            setSpeed(config.speed, motorId)
        }, 400)
        // 设置加速度为10rps/s
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066083006467c9', 'hex'))
            // sp.write(composeCmd4(motorId + '0660830064', ''))
            setAcc(config.acc, motorId)
        }, 500)
        // 设置减速度为10rps/s
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'0660840064d608', 'hex'))
            sp.write(composeCmd4(motorId + '0660840064', ''))
        }, 600)

        // 设置目标位置
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'10607a00020400030d402996','hex'))
            // 转换成脉冲格式
            let targetPos = config.posArr[targetP] * config.mmRatio
            setTargetPos(targetPos, motorId)
        }, 700)
        // 采集新位置并运行
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040001fd7d6', 'hex'))
            sp.write(composeCmd4(motorId + '066040001f', ''))
            //
            // let buf = Buffer.from(`0t${targetP}`)
            // server.send(buf, 0, buf.length, 6666, 'localhost')
        }, 800)
        // 此处可先将控制字位4置0，方便下一次快速采位
        setTimeout(function () {
            // sp.write(Buffer.from(motorId+'066040000fd61a', 'hex'))
            sp.write(composeCmd4(motorId + '066040000f', ''))
        }, 900)

        setTimeout(function () {
            requestAnimationFrame(drawBg)
        }, 1000)

    }

    function moveScreen(pNum, motorId) {

        if (config.opacity) {
            $('#swiper-box').hide()
        }

        console.log(`${currentPoint} moveto ${pNum}`)
        if (pNum !== currentPoint) {

            // 设置速度
            setTimeout(function () {
                // sp.write(Buffer.from(motorId+'1060810002040000000a1206','hex'))
                console.log('set speed +++')
                setSpeed(config.speed, motorId)
            }, 1)
            setTimeout(function () {
                setTargetPos(Number(config.posArr[pNum]) * Number(config.mmRatio), motorId)
            }, 100)
            setTimeout(function () {
                setReadyForNext(motorId)
            }, 200)
            setTimeout(function () {
                startMove(motorId)
                isMoving = true

            }, 300)

            setTimeout(function () {
                requestAnimationFrame(drawBg)
            }, 320)


            let s = Math.abs(config.posArr[pNum] - config.posArr[currentPoint])
            // console.log('s: ', s)

            let a = 160 * Number(config.acc) / 100
            let v = 160 * Number(config.speed) / 100
            // console.log('a:', a)
            // console.log('v: ', v)
            let t = (a * s + v * v) / (a * v)


        }


    }

    function moveScreenByInput(posVal, motorId) {
        console.log(`move to ${posVal}mm`)
        if (true) {

            setTimeout(function () {
                setTargetPos(posVal * Number(config.mmRatio), motorId)
            }, 10)
            setTimeout(function () {
                setReadyForNext(motorId)
            }, 30)
            setTimeout(function () {
                startMove(motorId)
                // isMoving=true

            }, 60)

        }


    }


    // 合成指令 buffer格式

    function composeCmd8(cmdHead, val) {
        let hexVal
        hexVal = toHex8(val)
        let tempCmd = cmdHead + hexVal
        let tempCrc = crc.ToModbusCRC16(Buffer.from(tempCmd, 'hex'))
        let buf = Buffer.from(tempCmd + tempCrc, 'hex')
        return buf
    }

    function composeCmd4(cmdHead, val) {
        let hexVal
        hexVal = toHex4(val)
        let tempCmd = cmdHead + hexVal
        let tempCrc = crc.ToModbusCRC16(Buffer.from(tempCmd, 'hex'))
        let buf = Buffer.from(tempCmd + tempCrc, 'hex')
        return buf
    }

    // 转换成8位16进制数
    function toHex8(num) {
        let numHex = num.toString(16)
        let zero8 = '00000000'
        let temp = 8 - numHex.length
        return zero8.substr(0, temp) + numHex
    }

    // 转换成4位16进制数
    function toHex4(num) {
        let numHex = num.toString(16)
        let zero4 = '0000'
        let temp = 4 - numHex.length
        return zero4.substr(0, temp) + numHex
    }

    function setSpeed(speed, motorId) {
        console.log('set speed', config.speed)
        sp.write(composeCmd8(motorId + '106081000204', speed))
    }

    function setAcc(acc, motorId) {
        console.log('set Acc:', acc)
        sp.write(composeCmd4(motorId + '066083', acc))
    }

    function setDeAcc(deAcc, motorId) {
        console.log('set de-Acc:', deAcc)
        sp.write(composeCmd4(motorId + '066084', deAcc))
    }

    function setZAcc(zAcc, motorId) {
        sp.write(composeCmd4(motorId + '06609a', zAcc))
    }

    function setZSpeed(zSpeed, motorId) {
        sp.write(composeCmd8(motorId + '106099000204', zSpeed))
    }

    function setZOffset(zOffset, motorId) {
        sp.write(composeCmd8(motorId + '10607c000204', zOffset))
    }

    function setTargetPos(pos, motorId) {
        console.log('set target Pos Pulse:', Number(pos))
        sp.write(composeCmd8(motorId + '10607a000204', pos))
    }

    function startMove(motorId) {
        console.log('start move')
        // sp.write(Buffer.from(motorId+'066040001fd7d6', 'hex'))
        // sp.write(composeCmd4(motorId + '066040001f', ''))
        sp.write(composeCmd4(motorId + '066040003f', ''))
    }

    function cancelOldTarget(motorId) {
        console.log('cancel old target')
        sp.write(composeCmd4(motorId + '066040002f', ''))
    }

    function getNewTarget(motorId) {
        console.log('get new target')
        sp.write(composeCmd4(motorId + '066040003f', ''))

    }

    function setReadyForNext(motorId) {
        console.log('set ready for next')
        // sp.write(Buffer.from(motorId+'066040000Fd61a', 'hex'))
        sp.write(composeCmd4(motorId + '066040000F', ''))
    }

    function pauseMove(motorId) {
        console.log('pause************')
        // sp.write(Buffer.from(motorId+'066040011fd646', 'hex'))
        sp.write(composeCmd4(motorId + '066040011f', ''))
    }

    function readPos(motorId) {
        // sp.write(Buffer.from(motorId+'03606400029BD4', 'hex'))
        sp.write(composeCmd4(motorId + '0360640002', ''))
    }


    // ****设置为位置模式********=0106606000015614


    // ****设置点位参数**************
    // 设置速度 =011060810002040000000a1206
    // 设置加速度=01066083006467c8
    // 设置减速度=010660840064d608


    // ********单点运动***
    // 设置目标位置=0110607a00020400030d402996
    // 采集新位置并运行=01066040001fd7d6
    // 将控制字位4置0，便于下一次快速采位=01066040000fd61a


    //设置udp服务器

    let dgram = require('dgram')
    let server = dgram.createSocket('udp4')
    server.on('close', () => {
        console.log('socket close')
    })

    server.on('error', (err) => {
        console.log('err')
    })

    server.on('listening', () => {
        console.log('socket listening')
    })

    let msgOn = false


    let tempNum = -1
    server.on('message', (msg, rinfo) => {

        let msgStr = ''
        for (let i = 0; i < msg.length; i++) {
            msgStr += String.fromCharCode(msg[i])
        }
        console.log('msgStr: ', msgStr)


        if (currentPoint >= 0 && msgOn == false) {

            if (msgStr == 'l' || msgStr == 'left') {
                if (config.zeroPoint == 'left') {
                    if (currentPoint > 0) {
                        targetPoint = currentPoint - 1
                        msgOn = true
                        moveScreen(targetPoint, config.id)
                    }
                }
                if (config.zeroPoint == 'right') {
                    if (currentPoint >= 0 && currentPoint < config.posArr.length - 1) {
                        targetPoint = currentPoint + 1
                        msgOn = true
                        moveScreen(targetPoint, config.id)
                    }
                }

            }

            if (msgStr == 'r' || msgStr == 'right') {
                if (config.zeroPoint == 'left') {
                    if (currentPoint < config.posArr.length - 1) {
                        msgOn = true
                        targetPoint = currentPoint + 1
                        moveScreen(targetPoint, config.id)
                    }
                }
                if (config.zeroPoint == 'right') {
                    if (currentPoint > 0) {
                        msgOn = true
                        targetPoint = currentPoint - 1
                        moveScreen(targetPoint, config.id)
                    }
                }

            }
            if (msgStr == 'h' || msgStr == 'home') {
                if (currentPoint > 0) {
                    msgOn = true
                    targetPoint = config.originPoint
                    moveScreen(targetPoint, config.id)
                }

            }

        }

        if (currentPoint >= 0) {
            if (isNumber(msgStr)) {
                // if (Number(msgStr) <= config.posArr.length && isMoving) {
                //     targetPoint = Number(msgStr) - 1
                //
                //     setTimeout(function () {
                //         cancelOldTarget(config.id)
                //     }, 50)
                //
                //     // setTimeout(function (){
                //     //     pauseMove(config.id)
                //     // },500)
                //
                //     setTimeout(function () {
                //         setAcc(1, config.id)
                //     }, 100)
                //     setTimeout(function () {
                //         setDeAcc(1, config.id)
                //     }, 150)
                //
                //
                //     setTimeout(function () {
                //         getNewTarget(config.id)
                //     }, 200)
                //
                //
                //     setTimeout(function () {
                //         moveScreen(targetPoint, config.id)
                //     }, 250)
                //
                // }

                if (Number(msgStr) <= config.posArr.length && !isMoving) {
                    targetPoint = Number(msgStr) - 1
                    moveScreen(targetPoint, config.id)
                }
            }
        }
    })

    // 判断消息是否是数字
    function isNumber(val) {
        var regPos = /^\d+(\.\d+)?$/ //非负浮点数
        var regNeg = /^(-(([0-9]+\.[0-9]*[1-9][0-9]*)|([0-9]*[1-9][0-9]*\.[0-9]+)|([0-9]*[1-9][0-9]*)))$/ //负浮点数
        if (regPos.test(val) || regNeg.test(val)) {
            return true
        } else {
            return false
        }
    }

    server.bind(6667)

})