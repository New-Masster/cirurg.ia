from dotenv import load_dotenv
load_dotenv('backend/.env')
from backend.auth import create_access_token

if __name__ == '__main__':
    token = create_access_token({'sub':'tester@example.com','role':'estudante'})
    print(token)
