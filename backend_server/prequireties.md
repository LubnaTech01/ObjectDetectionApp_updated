first create a virutal env by typing the below command

python -m venv .mydetector

you wil see a folder with the name .mydetector is created in your directory

in order to activate the evn type the below

.\.mydetector\Scripts\activate

you will see (.mydetector) at the beginning of line in the powersehll

befor installing the lib you need to download some inmport tools 

first install cmake lib by doubling clicking on the "cmake-4.0.2-windows-x86_64.msi"

second you need to install the c++ dev tool inorder for the cmake to work you can install this by doubble clicking on the "VisualStudioSetup.exe"
note (
        when you run this set up it will download the configuration file from the internet by some chance if the files are not being downloaded at all try to use the proxy server like porton vpn
        when the files are being done a new page will open and you will see multiple devtools for multiple environments you need to look for the "Desktop developemt with c++" check that box and click install 
)
after this install the tesseract for text extraction by clicking the "tesseract-ocr-w64-setup-5.5.0.20241111.exe" 
finally install the required lib
activate the virtual env
pip install -r requiretments.txt

hopefully every thing goes smoothly


for the frontend you need node server 
install the node server using chocolaty

open powersehll as admin privilage run the below command

Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

after that close the terminal and reopen it with the admin privilage run the following

choco install nodejs.install

close the terminal and reopen it again and type 
node -v
if it desplay some number your are done 
in you project root dir type this 
npm install 
this will install all the packages that i use  in this project
in order to run the project type 
npm run android
note (
    first the build a dummy project to make sure you have setup the env correclty
    (https://reactnative.dev/docs/environment-setup)
)